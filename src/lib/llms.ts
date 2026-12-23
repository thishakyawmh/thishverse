import { createClient } from "@supabase/supabase-js"
import { getSiteUrl } from "@/lib/site-url"

export interface LlmsCategory {
    name: string
    slug: string
    description: string | null
}

export interface LlmsPost {
    title: string
    slug: string
    excerpt: string | null
    content: string
    language: string
    published_at: string | null
    updated_at: string | null
    authorName: string
    categoryName: string | null
}

export const LLMS_TEXT_HEADERS = {
    "Content-Type": "text/plain; charset=utf-8",
    "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
} as const

export function getLlmsPostUrl(baseUrl: string, post: Pick<LlmsPost, "language" | "slug">): string {
    const lang = post.language || "en"
    return `${baseUrl}/${lang}/posts/${encodeURIComponent(post.slug)}`
}

/**
 * Fetches published categories and articles using a stateless Supabase client
 * so /llms.txt and /llms-full.txt remain ISR-cacheable without cookie reads.
 */
export async function getLlmsData(): Promise<{
    baseUrl: string
    categories: LlmsCategory[]
    posts: LlmsPost[]
}> {
    const baseUrl = getSiteUrl()
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    if (!supabaseUrl || !supabaseAnonKey) {
        return { baseUrl, categories: [], posts: [] }
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
        auth: { persistSession: false },
    })

    const [{ data: categoriesData }, { data: postsData }] = await Promise.all([
        supabase
            .from("categories")
            .select("name, slug, description")
            .order("name"),
        supabase
            .from("posts")
            .select(`
                title,
                slug,
                excerpt,
                content,
                language,
                published_at,
                updated_at,
                author:profiles!posts_author_id_fkey(full_name),
                categories:post_categories(category:categories(name))
            `)
            .eq("status", "published")
            .order("published_at", { ascending: false }),
    ])

    const categories: LlmsCategory[] = (categoriesData || []).map((c) => ({
        name: c.name,
        slug: c.slug,
        description: c.description ?? null,
    }))

    const posts: LlmsPost[] = (postsData || []).map((p) => {
        const authorObj = p.author as unknown as { full_name?: string | null } | null
        const catRows = p.categories as unknown as { category?: { name?: string | null } | null }[] | null
        const categoryName = catRows?.find((row) => row?.category?.name)?.category?.name ?? null

        return {
            title: p.title,
            slug: p.slug,
            excerpt: p.excerpt ?? null,
            content: p.content || "",
            language: p.language || "en",
            published_at: p.published_at ?? null,
            updated_at: p.updated_at ?? null,
            authorName: authorObj?.full_name || "ThishVerse",
            categoryName,
        }
    })

    return { baseUrl, categories, posts }
}

