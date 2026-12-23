import { createClient, type SupabaseClient } from "@supabase/supabase-js"
import { revalidatePath } from "next/cache"
import { getSiteUrl } from "@/lib/site-url"
import { sanitizeSlug, slugify, transformGoogleDriveUrl } from "@/lib/utils"

export type PostLanguage = "en" | "si"
export type PostStatus = "draft" | "published"

export class AiPublishingError extends Error {
    statusCode: number

    constructor(message: string, statusCode: number = 400) {
        super(message)
        this.name = "AiPublishingError"
        this.statusCode = statusCode
    }
}

export interface CreateAiPostInput {
    title: string
    content: string
    excerpt?: string | null
    slug?: string | null
    language?: PostLanguage
    status?: PostStatus
    featured?: boolean
    cover_image_url?: string | null
    categories?: string[]
    tags?: string[]
}

export interface UpdateAiPostInput {
    title?: string
    content?: string
    excerpt?: string | null
    slug?: string | null
    language?: PostLanguage
    status?: PostStatus
    featured?: boolean
    cover_image_url?: string | null
    categories?: string[]
    tags?: string[]
}

export interface ListPostsFilters {
    language?: string
    status?: string
    search?: string
    limit?: number
}

function getSupabaseAdmin(): SupabaseClient {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !serviceRoleKey) {
        throw new AiPublishingError("Supabase service credentials missing on server.", 500)
    }

    return createClient(supabaseUrl, serviceRoleKey, {
        auth: { persistSession: false },
    })
}

function normalizeLanguage(value: unknown, fallback: PostLanguage = "en"): PostLanguage {
    if (value === undefined || value === null || value === "") return fallback
    if (value === "en" || value === "si") return value
    throw new AiPublishingError("Invalid language. Expected 'en' or 'si'.", 400)
}

function normalizeStatus(value: unknown, fallback: PostStatus = "draft"): PostStatus {
    if (value === undefined || value === null || value === "") return fallback
    if (value === "draft" || value === "published") return value
    throw new AiPublishingError("Invalid status. Expected 'draft' or 'published'.", 400)
}

function formatPostLinks(baseUrl: string, post: { id: string; slug: string; language: string }) {
    const lang = post.language || "en"
    return {
        admin_url: `${baseUrl}/admin/posts/${post.id}`,
        public_url: `${baseUrl}/${lang}/posts/${encodeURIComponent(post.slug)}`,
    }
}

async function resolveDefaultAuthorId(supabase: SupabaseClient): Promise<string> {
    const envAuthorId = process.env.AI_DEFAULT_AUTHOR_ID?.trim()
    if (envAuthorId) return envAuthorId

    const { data: adminProfile, error } = await supabase
        .from("profiles")
        .select("id")
        .eq("role", "admin")
        .limit(1)
        .maybeSingle()

    if (error || !adminProfile?.id) {
        throw new AiPublishingError(
            "Could not resolve default admin author. Set AI_DEFAULT_AUTHOR_ID or ensure an admin profile exists.",
            500
        )
    }

    return adminProfile.id
}

async function ensureUniqueSlug(
    supabase: SupabaseClient,
    rawSlug: string | null | undefined,
    title: string,
    language: PostLanguage,
    excludePostId?: string
): Promise<string> {
    const base = sanitizeSlug(rawSlug || "", title) || `post-${Date.now()}`
    const langSuffix = `-${language}`
    const candidateBase = base.endsWith("-en") || base.endsWith("-si") ? base : `${base}${langSuffix}`

    let candidate = candidateBase
    for (let attempt = 1; attempt <= 20; attempt++) {
        let query = supabase.from("posts").select("id").eq("slug", candidate).limit(1)
        if (excludePostId) {
            query = query.neq("id", excludePostId)
        }
        const { data } = await query
        if (!data || data.length === 0) {
            return candidate
        }
        candidate = `${candidateBase}-${attempt + 1}`
    }

    return `${candidateBase}-${Date.now()}`
}

async function resolveCategoryIds(supabase: SupabaseClient, inputs: string[]): Promise<string[]> {
    const cleaned = Array.from(new Set(inputs.map((s) => s.trim()).filter(Boolean)))
    if (cleaned.length === 0) return []

    const { data: allCategories, error } = await supabase
        .from("categories")
        .select("id, name, slug")

    if (error || !allCategories) {
        throw new AiPublishingError("Failed to fetch categories from database.", 500)
    }

    const resolvedIds: string[] = []
    const unknown: string[] = []

    for (const item of cleaned) {
        const lower = item.toLowerCase()
        const match = allCategories.find(
            (cat) =>
                cat.id === item ||
                cat.slug.toLowerCase() === lower ||
                cat.name.toLowerCase() === lower
        )
        if (match) {
            resolvedIds.push(match.id)
        } else {
            unknown.push(item)
        }
    }

    if (unknown.length > 0) {
        const available = allCategories.map((c) => `${c.slug} (${c.name})`).join(", ")
        throw new AiPublishingError(
            `Unknown categories: ${unknown.join(", ")}. Available categories: ${available}`,
            400
        )
    }

    return Array.from(new Set(resolvedIds))
}

async function syncPostCategories(
    supabase: SupabaseClient,
    postId: string,
    categoryInputs: string[],
    replaceExisting: boolean
): Promise<string[]> {
    const categoryIds = await resolveCategoryIds(supabase, categoryInputs)

    if (replaceExisting) {
        await supabase.from("post_categories").delete().eq("post_id", postId)
    }

    if (categoryIds.length === 0) return []

    const { error } = await supabase
        .from("post_categories")
        .insert(categoryIds.map((category_id) => ({ post_id: postId, category_id })))

    if (error) {
        throw new AiPublishingError(`Failed to link categories: ${error.message}`, 500)
    }

    const { data: cats } = await supabase
        .from("categories")
        .select("slug")
        .in("id", categoryIds)

    return (cats || []).map((c) => c.slug)
}

async function syncPostTags(
    supabase: SupabaseClient,
    postId: string,
    tagNames: string[],
    replaceExisting: boolean
): Promise<void> {
    const cleanedNames = Array.from(new Set(tagNames.map((t) => t.trim()).filter(Boolean)))

    if (replaceExisting) {
        await supabase.from("post_tags").delete().eq("post_id", postId)
    }

    if (cleanedNames.length === 0) return

    const { data: existingTags, error: fetchError } = await supabase
        .from("tags")
        .select("id, name, slug")

    if (fetchError) {
        throw new AiPublishingError(`Failed to query tags: ${fetchError.message}`, 500)
    }

    const byKey = new Map<string, string>()
    for (const tag of existingTags || []) {
        byKey.set(tag.name.toLowerCase(), tag.id)
        byKey.set(tag.slug.toLowerCase(), tag.id)
    }

    const resolvedIds: string[] = []
    const toCreate: { name: string; slug: string }[] = []

    for (const name of cleanedNames) {
        const slug = slugify(name) || sanitizeSlug(name)
        const found = byKey.get(name.toLowerCase()) || (slug ? byKey.get(slug.toLowerCase()) : undefined)
        if (found) {
            resolvedIds.push(found)
        } else if (slug) {
            toCreate.push({ name, slug })
            // Reserve slug in map to avoid duplicates within the same request
            byKey.set(slug.toLowerCase(), "__pending__")
        }
    }

    if (toCreate.length > 0) {
        const { data: created, error: createErr } = await supabase
            .from("tags")
            .insert(toCreate)
            .select("id")

        if (createErr) {
            throw new AiPublishingError(`Failed to create tags: ${createErr.message}`, 500)
        }
        if (created) {
            resolvedIds.push(...created.map((t) => t.id))
        }
    }

    const uniqueTagIds = Array.from(new Set(resolvedIds.filter((id) => id !== "__pending__")))
    if (uniqueTagIds.length === 0) return

    const { error: linkErr } = await supabase
        .from("post_tags")
        .insert(uniqueTagIds.map((tag_id) => ({ post_id: postId, tag_id })))

    if (linkErr) {
        throw new AiPublishingError(`Failed to link tags: ${linkErr.message}`, 500)
    }
}

function revalidatePostPaths(lang: string, slug: string, categorySlugs: string[] = []): void {
    try {
        revalidatePath(`/${lang}`)
        revalidatePath(`/${lang}/posts`)
        revalidatePath(`/${lang}/posts/${encodeURIComponent(slug)}`)
        for (const catSlug of categorySlugs) {
            revalidatePath(`/${lang}/category/${catSlug}`)
        }
        revalidatePath("/sitemap.xml")
        revalidatePath("/rss.xml")
        revalidatePath("/llms.txt")
        revalidatePath("/llms-full.txt")
    } catch {
        // Ignore revalidation errors outside Next.js request context
    }
}

export async function listCategories() {
    const supabase = getSupabaseAdmin()
    const { data, error } = await supabase
        .from("categories")
        .select("id, name, slug, description")
        .order("name")

    if (error) {
        throw new AiPublishingError(`Failed to list categories: ${error.message}`, 500)
    }

    return data || []
}

export async function listPosts(filters: ListPostsFilters = {}) {
    const supabase = getSupabaseAdmin()
    const baseUrl = getSiteUrl()
    const limit = Math.min(Math.max(Number(filters.limit) || 20, 1), 50)

    let query = supabase
        .from("posts")
        .select(`
            id,
            title,
            slug,
            excerpt,
            status,
            featured,
            language,
            published_at,
            updated_at,
            created_at,
            categories:post_categories(category:categories(name, slug)),
            tags:post_tags(tag:tags(name, slug))
        `)
        .order("created_at", { ascending: false })
        .limit(limit)

    if (filters.language === "en" || filters.language === "si") {
        query = query.eq("language", filters.language)
    }
    if (filters.status === "draft" || filters.status === "published") {
        query = query.eq("status", filters.status)
    }
    if (filters.search?.trim()) {
        const term = filters.search.trim().replace(/[,%()]/g, " ")
        query = query.or(`title.ilike.%${term}%,excerpt.ilike.%${term}%`)
    }

    const { data, error } = await query
    if (error) {
        throw new AiPublishingError(`Failed to list posts: ${error.message}`, 500)
    }

    return (data || []).map((post) => ({
        id: post.id,
        title: post.title,
        slug: post.slug,
        excerpt: post.excerpt,
        status: post.status,
        featured: post.featured,
        language: post.language,
        published_at: post.published_at,
        updated_at: post.updated_at,
        categories: (post.categories as unknown as { category: { name: string; slug: string } | null }[])
            ?.map((c) => c.category)
            .filter(Boolean) || [],
        tags: (post.tags as unknown as { tag: { name: string; slug: string } | null }[])
            ?.map((t) => t.tag)
            .filter(Boolean) || [],
        ...formatPostLinks(baseUrl, post),
    }))
}

export async function getPostByIdOrSlug(identifier: { id?: string; slug?: string }) {
    const supabase = getSupabaseAdmin()
    const baseUrl = getSiteUrl()

    if (!identifier.id && !identifier.slug) {
        throw new AiPublishingError("Provide either 'id' or 'slug'.", 400)
    }

    let query = supabase
        .from("posts")
        .select(`
            *,
            categories:post_categories(category:categories(id, name, slug)),
            tags:post_tags(tag:tags(id, name, slug))
        `)

    if (identifier.id) {
        query = query.eq("id", identifier.id)
    } else if (identifier.slug) {
        query = query.eq("slug", identifier.slug)
    }

    const { data, error } = await query.maybeSingle()
    if (error) {
        throw new AiPublishingError(`Failed to fetch post: ${error.message}`, 500)
    }
    if (!data) {
        throw new AiPublishingError("Post not found.", 404)
    }

    return {
        ...data,
        categories: (data.categories as unknown as { category: unknown }[])?.map((c) => c.category).filter(Boolean) || [],
        tags: (data.tags as unknown as { tag: unknown }[])?.map((t) => t.tag).filter(Boolean) || [],
        ...formatPostLinks(baseUrl, data),
    }
}

export async function createAiPost(input: CreateAiPostInput) {
    const title = typeof input.title === "string" ? input.title.trim() : ""
    const content = typeof input.content === "string" ? input.content.trim() : ""

    if (!title) throw new AiPublishingError("'title' is required.", 400)
    if (!content) throw new AiPublishingError("'content' is required.", 400)

    const language = normalizeLanguage(input.language, "en")
    // Default safely to draft unless explicitly requested to publish
    const status = normalizeStatus(input.status, "draft")
    const featured = Boolean(input.featured)

    const supabase = getSupabaseAdmin()
    const baseUrl = getSiteUrl()

    const authorId = await resolveDefaultAuthorId(supabase)
    const slug = await ensureUniqueSlug(supabase, input.slug, title, language)

    // Pre-validate categories before inserting post so invalid category errors fail cleanly
    const categoryInputs = Array.isArray(input.categories) ? input.categories : []
    if (categoryInputs.length > 0) {
        await resolveCategoryIds(supabase, categoryInputs)
    }

    const coverImageUrl = input.cover_image_url
        ? transformGoogleDriveUrl(input.cover_image_url.trim()) || null
        : null

    const { data: createdPost, error } = await supabase
        .from("posts")
        .insert({
            title,
            slug,
            excerpt: typeof input.excerpt === "string" ? input.excerpt.trim() || null : null,
            content,
            cover_image_url: coverImageUrl,
            author_id: authorId,
            status,
            featured,
            language,
            published_at: status === "published" ? new Date().toISOString() : null,
        })
        .select("id, title, slug, status, language, featured, published_at, created_at")
        .single()

    if (error || !createdPost) {
        throw new AiPublishingError(`Failed to create post: ${error?.message || "Unknown error"}`, 500)
    }

    let categorySlugs: string[] = []
    if (categoryInputs.length > 0) {
        categorySlugs = await syncPostCategories(supabase, createdPost.id, categoryInputs, false)
    }

    if (Array.isArray(input.tags) && input.tags.length > 0) {
        await syncPostTags(supabase, createdPost.id, input.tags, false)
    }

    if (status === "published") {
        revalidatePostPaths(createdPost.language, createdPost.slug, categorySlugs)
    }

    return {
        ...createdPost,
        ...formatPostLinks(baseUrl, createdPost),
    }
}

export async function updateAiPost(id: string, input: UpdateAiPostInput) {
    if (!id?.trim()) {
        throw new AiPublishingError("Post 'id' is required.", 400)
    }

    const supabase = getSupabaseAdmin()
    const baseUrl = getSiteUrl()

    const { data: existing, error: fetchError } = await supabase
        .from("posts")
        .select("id, title, slug, status, language, published_at")
        .eq("id", id)
        .maybeSingle()

    if (fetchError) {
        throw new AiPublishingError(`Failed to fetch existing post: ${fetchError.message}`, 500)
    }
    if (!existing) {
        throw new AiPublishingError("Post not found.", 404)
    }

    const nextLanguage = input.language !== undefined
        ? normalizeLanguage(input.language)
        : (existing.language as PostLanguage)
    const nextStatus = input.status !== undefined
        ? normalizeStatus(input.status)
        : (existing.status as PostStatus)
    const nextTitle = typeof input.title === "string" ? input.title.trim() : existing.title

    if (!nextTitle) {
        throw new AiPublishingError("'title' cannot be empty.", 400)
    }

    if (Array.isArray(input.categories) && input.categories.length > 0) {
        await resolveCategoryIds(supabase, input.categories)
    }

    const updates: Record<string, unknown> = {
        updated_at: new Date().toISOString(),
    }

    if (typeof input.title === "string") updates.title = nextTitle
    if (typeof input.content === "string") {
        const trimmedContent = input.content.trim()
        if (!trimmedContent) throw new AiPublishingError("'content' cannot be empty.", 400)
        updates.content = trimmedContent
    }
    if (input.excerpt !== undefined) {
        updates.excerpt = typeof input.excerpt === "string" ? input.excerpt.trim() || null : null
    }
    if (input.cover_image_url !== undefined) {
        updates.cover_image_url = typeof input.cover_image_url === "string"
            ? transformGoogleDriveUrl(input.cover_image_url.trim()) || null
            : null
    }
    if (input.featured !== undefined) updates.featured = Boolean(input.featured)
    if (input.language !== undefined) updates.language = nextLanguage
    if (input.status !== undefined) {
        updates.status = nextStatus
        if (nextStatus === "published" && !existing.published_at) {
            updates.published_at = new Date().toISOString()
        } else if (nextStatus === "draft") {
            updates.published_at = null
        }
    }
    if (input.slug !== undefined && input.slug !== null && input.slug.trim()) {
        updates.slug = await ensureUniqueSlug(supabase, input.slug, nextTitle, nextLanguage, existing.id)
    }

    const { data: updatedPost, error: updateError } = await supabase
        .from("posts")
        .update(updates)
        .eq("id", existing.id)
        .select("id, title, slug, status, language, featured, published_at, updated_at")
        .single()

    if (updateError || !updatedPost) {
        throw new AiPublishingError(`Failed to update post: ${updateError?.message || "Unknown error"}`, 500)
    }

    let categorySlugs: string[] = []
    if (Array.isArray(input.categories)) {
        categorySlugs = await syncPostCategories(supabase, existing.id, input.categories, true)
    }

    if (Array.isArray(input.tags)) {
        await syncPostTags(supabase, existing.id, input.tags, true)
    }

    if (existing.status === "published" || updatedPost.status === "published") {
        revalidatePostPaths(existing.language, existing.slug, categorySlugs)
        revalidatePostPaths(updatedPost.language, updatedPost.slug, categorySlugs)
    }

    return {
        ...updatedPost,
        ...formatPostLinks(baseUrl, updatedPost),
    }
}
