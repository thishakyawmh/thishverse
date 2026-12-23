import { notFound, permanentRedirect } from "next/navigation"
import Image from "next/image"
import Link from "next/link"
import { Suspense } from "react"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Separator } from "@/components/ui/separator"
import { MarkdownRenderer } from "@/components/markdown-renderer"
import { ViewTracker } from "@/components/view-tracker"
import { LikeButton } from "@/components/like-button"
import { CopyLinkButton } from "@/components/copy-link-button"
import { CommentSection, CommentSectionSkeleton } from "@/components/comment-section"
import { PostCard } from "@/components/post-card"
import { ImageCarousel } from "@/components/image-carousel"
import { AdSlot } from "@/components/ad-slot"
import { createClient } from "@/lib/supabase/client"
import { formatDate, getReadingTime, getSlugCandidates, transformGoogleDriveUrl } from "@/lib/utils"
import { getAbsoluteUrl, getSiteUrl } from "@/lib/site-url"
import { Eye, Clock, Calendar, ArrowLeft } from "lucide-react"
import type { Metadata } from "next"
import type { Category, Comment, Post, Profile } from "@/lib/types"

export const revalidate = 3600 // Revalidate at most once per hour

export async function generateStaticParams() {
    const supabase = createClient()

    const { data: posts } = await supabase
        .from("posts")
        .select("slug, language")
        .eq("status", "published")
        .limit(100) // Pre-render top 100 posts

    if (!posts) return []

    return posts.map((post) => ({
        lang: post.language,
        slug: post.slug,
    }))
}

interface PostPageProps {
    params: Promise<{ slug: string; lang: string }>
}

async function getPost(slug: string, lang?: string) {
    const supabase = createClient()
    const slugCandidates = getSlugCandidates(slug)

    const { data: posts } = await supabase
        .from("posts")
        .select(`
      *,
      author:profiles!posts_author_id_fkey(id, full_name, avatar_url, email),
      categories:post_categories(category:categories(*)),
      tags:post_tags(tag:tags(*))
    `)
        .in("slug", slugCandidates)
        .eq("status", "published")
        .limit(5)

    const post = (lang ? posts?.find((p) => p.language === lang) : undefined) || posts?.[0]

    if (!post) return null

    // Get stats from aggregated post_stats view to bypass Row Level Security filters on detail tables
    const { data: stats } = await supabase
        .from("post_stats")
        .select("view_count, like_count")
        .eq("post_id", post.id)
        .maybeSingle()

    return {
        ...post,
        categories: (post.categories?.map((pc: { category: unknown }) => pc.category) || []).filter(Boolean),
        tags: (post.tags?.map((pt: { tag: unknown }) => pt.tag) || []).filter(Boolean),
        view_count: stats?.view_count || 0,
        like_count: stats?.like_count || 0,
    }
}

async function getComments(postId: string) {
    const supabase = createClient()

    const { data } = await supabase
        .from("comments")
        .select(`
      *,
      user:profiles!comments_user_id_fkey(id, full_name, avatar_url)
    `)
        .eq("post_id", postId)
        .eq("status", "approved")
        .order("created_at", { ascending: true })

    return (data || []) as (Comment & { user: Profile })[]
}

async function getRelatedPosts(postId: string, lang: string, categoryIds: string[] = []) {
    const supabase = createClient()
    const selectClause = `
      *,
      categories:post_categories(category:categories(*))
    `
    type RawRelatedPost = Omit<Post, "categories"> & {
        categories?: { category: Category | null }[] | null
    }
    const mapCategories = (rows: RawRelatedPost[]): Array<Post & { categories: Category[] }> =>
        rows.map((post) => ({
            ...post,
            categories: (post.categories || [])
                .map((pc) => pc.category)
                .filter((cat): cat is Category => Boolean(cat)),
        }))

    let sameCategoryPosts: RawRelatedPost[] = []

    if (categoryIds.length > 0) {
        const { data: matchingLinks } = await supabase
            .from("post_categories")
            .select("post_id")
            .in("category_id", categoryIds)
            .neq("post_id", postId)

        const candidateIds = Array.from(new Set((matchingLinks || []).map((row) => row.post_id)))

        if (candidateIds.length > 0) {
            const { data } = await supabase
                .from("posts")
                .select(selectClause)
                .eq("status", "published")
                .eq("language", lang)
                .in("id", candidateIds)
                .order("published_at", { ascending: false })
                .limit(3)

            sameCategoryPosts = (data as RawRelatedPost[] | null) || []
        }
    }

    if (sameCategoryPosts.length >= 3) {
        return mapCategories(sameCategoryPosts)
    }

    const excludedIds = [postId, ...sameCategoryPosts.map((p) => p.id)]
    const { data: fallbackData } = await supabase
        .from("posts")
        .select(selectClause)
        .eq("status", "published")
        .eq("language", lang)
        .not("id", "in", `(${excludedIds.join(",")})`)
        .order("published_at", { ascending: false })
        .limit(3 - sameCategoryPosts.length)

    return mapCategories([...sameCategoryPosts, ...((fallbackData as RawRelatedPost[] | null) || [])])
}

export async function generateMetadata({ params }: PostPageProps): Promise<Metadata> {
    const { slug, lang } = await params
    const post = await getPost(slug, lang)

    if (!post) {
        return { title: "Post Not Found" }
    }

    const postLang = post.language || lang || "en"
    const canonicalPath = `/${postLang}/posts/${encodeURIComponent(post.slug)}`
    const categoryNames = (post.categories || [])
        .map((c: { name?: string } | null) => c?.name)
        .filter((name: string | undefined): name is string => Boolean(name))
    const tagNames = (post.tags || [])
        .map((t: { name?: string } | null) => t?.name)
        .filter((name: string | undefined): name is string => Boolean(name))
    const keywordList = Array.from(new Set([...categoryNames, ...tagNames]))
    const rawImage = post.cover_image_url ? transformGoogleDriveUrl(post.cover_image_url) : undefined
    const images = rawImage
        ? [
            {
                url: rawImage,
                width: 1200,
                height: 630,
                alt: post.title,
            },
        ]
        : undefined

    return {
        title: post.title,
        description: post.excerpt || "",
        ...(keywordList.length > 0 ? { keywords: keywordList } : {}),
        alternates: {
            canonical: canonicalPath,
        },
        openGraph: {
            title: post.title,
            description: post.excerpt || "",
            type: "article",
            url: canonicalPath,
            publishedTime: post.published_at || undefined,
            modifiedTime: post.updated_at || undefined,
            authors: post.author?.full_name ? [post.author.full_name] : undefined,
            ...(categoryNames[0] ? { section: categoryNames[0] } : {}),
            ...(tagNames.length > 0 ? { tags: tagNames } : {}),
            images,
            locale: postLang === "si" ? "si_LK" : "en_US",
        },
        twitter: {
            card: "summary_large_image",
            title: post.title,
            description: post.excerpt || "",
            images: rawImage ? [rawImage] : undefined,
        },
    }
}

async function CommentsWrapper({ postId }: { postId: string }) {
    const comments = await getComments(postId)
    return <CommentSection postId={postId} initialComments={comments} />
}

export default async function PostPage({ params }: PostPageProps) {
    const { slug, lang } = await params
    const post = await getPost(slug, lang)

    if (!post) {
        notFound()
    }

    let decodedSlug = slug
    try {
        decodedSlug = decodeURIComponent(slug)
    } catch {
        decodedSlug = slug
    }

    if (decodedSlug !== post.slug) {
        permanentRedirect(`/${post.language || lang}/posts/${encodeURIComponent(post.slug)}`)
    }

    const readingTime = getReadingTime(post.content)
    const categoryIds = (post.categories || [])
        .map((cat: { id?: string } | null) => cat?.id)
        .filter((id: string | undefined): id is string => Boolean(id))
    const relatedPosts = await getRelatedPosts(post.id, lang, categoryIds)

    // Structured data for SEO & GEO (BlogPosting + BreadcrumbList)
    const postLang = post.language || lang || "en"
    const postUrl = getAbsoluteUrl(`/${postLang}/posts/${encodeURIComponent(post.slug)}`)
    const primaryCategory = (post.categories?.[0] as { name?: string; slug?: string } | undefined) || null
    const articleKeywords = Array.from(
        new Set([
            ...(post.categories || []).map((c: { name?: string }) => c?.name).filter(Boolean),
            ...(post.tags || []).map((t: { name?: string }) => t?.name).filter(Boolean),
        ])
    )
    const wordCount = post.content ? post.content.trim().split(/\s+/).filter(Boolean).length : 0

    const structuredData = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "BlogPosting",
                "@id": `${postUrl}#article`,
                mainEntityOfPage: {
                    "@type": "WebPage",
                    "@id": postUrl,
                },
                url: postUrl,
                headline: post.title,
                description: post.excerpt,
                image: post.cover_image_url ? transformGoogleDriveUrl(post.cover_image_url) : undefined,
                inLanguage: postLang === "si" ? "si-LK" : "en",
                ...(primaryCategory?.name ? { articleSection: primaryCategory.name } : {}),
                ...(articleKeywords.length > 0 ? { keywords: articleKeywords.join(", ") } : {}),
                ...(wordCount > 0 ? { wordCount } : {}),
                isAccessibleForFree: true,
                datePublished: post.published_at,
                dateModified: post.updated_at,
                author: {
                    "@type": "Person",
                    name: post.author?.full_name || "ThishVerse",
                },
                publisher: {
                    "@type": "Organization",
                    "@id": `${getSiteUrl()}/#organization`,
                    name: "ThishVerse",
                    logo: {
                        "@type": "ImageObject",
                        url: getAbsoluteUrl("/images/logo.png"),
                    },
                },
            },
            {
                "@type": "BreadcrumbList",
                itemListElement: [
                    {
                        "@type": "ListItem",
                        position: 1,
                        name: "Home",
                        item: getAbsoluteUrl(`/${postLang}`),
                    },
                    primaryCategory?.slug && primaryCategory?.name
                        ? {
                            "@type": "ListItem",
                            position: 2,
                            name: primaryCategory.name,
                            item: getAbsoluteUrl(`/${postLang}/category/${primaryCategory.slug}`),
                        }
                        : {
                            "@type": "ListItem",
                            position: 2,
                            name: "All Posts",
                            item: getAbsoluteUrl(`/${postLang}/posts`),
                        },
                    {
                        "@type": "ListItem",
                        position: 3,
                        name: post.title,
                        item: postUrl,
                    },
                ],
            },
        ],
    }

    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
            />
            <ViewTracker postId={post.id} />

            <article className="container mx-auto px-8 py-6 sm:py-8 md:py-12 wrap-break-word animate-page-fade">
                {/* Back link */}
                <Link
                    href={`/${lang}/posts`}
                    className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-4 sm:mb-6 transition-colors text-sm sm:text-base"
                >
                    <ArrowLeft className="h-4 w-4" />
                    Back to all posts
                </Link>

                <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_280px] xl:grid-cols-[minmax(0,1fr)_300px] gap-8 lg:gap-12 items-start">
                    {/* Main Content */}
                    <div className="w-full max-w-4xl">
                        {/* Header */}
                        <header className="mb-6 sm:mb-8">
                            {/* Categories */}
                            {post.categories && post.categories.length > 0 && (
                                <div className="flex flex-wrap gap-2 mb-3 sm:mb-4">
                                    {post.categories.map((category: { id: string; name: string; slug: string }) => (
                                        <Link key={category.id} href={`/${lang}/category/${category.slug}`}>
                                            <Badge variant="secondary" className="hover:bg-primary hover:text-primary-foreground transition-colors text-xs sm:text-sm">
                                                {category.name}
                                            </Badge>
                                        </Link>
                                    ))}
                                </div>
                            )}

                            {/* Title */}
                            <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-[2.625rem] font-bold tracking-tight mb-3 sm:mb-4 wrap-break-word">
                                {post.title}
                            </h1>

                            {/* Excerpt */}
                            {post.excerpt && (
                                <p className="text-sm sm:text-base md:text-lg text-muted-foreground mb-4 sm:mb-6 font-medium leading-relaxed">
                                    {post.excerpt}
                                </p>
                            )}

                            {/* Meta */}
                            <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-xs sm:text-sm text-muted-foreground">
                                {/* Author */}
                                {post.author && (
                                    <div className="flex items-center gap-2">
                                        <Avatar className="h-7 w-7 sm:h-8 sm:w-8">
                                            <AvatarImage src={post.author.avatar_url || ""} />
                                            <AvatarFallback>
                                                {post.author.full_name?.charAt(0) || "A"}
                                            </AvatarFallback>
                                        </Avatar>
                                        <span className="font-medium">{post.author.full_name}</span>
                                    </div>
                                )}

                                <Separator orientation="vertical" className="h-4 hidden sm:block" />

                                <div className="flex items-center gap-1">
                                    <Calendar className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                                    {formatDate(post.published_at || post.created_at)}
                                </div>

                                <div className="flex items-center gap-1">
                                    <Clock className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                                    {readingTime} min read
                                </div>
                            </div>
                        </header>





                        {/* Cover Image */}
                        {post.cover_image_url && (
                            <div className="relative aspect-video w-full mb-8 rounded-xl overflow-hidden">
                                <Image
                                    src={transformGoogleDriveUrl(post.cover_image_url)}
                                    alt={post.title}
                                    fill
                                    className="object-cover"
                                    priority
                                    sizes="(max-width: 1024px) 100vw, 896px"
                                />
                            </div>
                        )}

                        {/* Top Ad Unit */}
                        <AdSlot
                            key={`${post.id}-below-title`}
                            slot="below-title"
                            adSlotId={process.env.NEXT_PUBLIC_ADSENSE_SLOT_BELOW_TITLE ?? "1647874454"}
                            format="auto"
                            lang={lang}
                        />

                        {/* Content */}
                        <MarkdownRenderer content={post.content} />

                        {/* End of Article Ad Unit */}
                        <AdSlot
                            key={`${post.id}-end-article`}
                            slot="end-article"
                            adSlotId={process.env.NEXT_PUBLIC_ADSENSE_SLOT_END_ARTICLE ?? "1344622124"}
                            format="auto"
                            lang={lang}
                        />

                        {/* Tags */}
                        {post.tags && post.tags.length > 0 && (
                            <div className="mt-8 pt-6 border-t">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-sm text-muted-foreground">Tags:</span>
                                    {post.tags.map((tag: { id: string; name: string; slug: string }) => (
                                        <Link key={tag.id} href={`/${lang}/tag/${tag.slug}`}>
                                            <Badge variant="outline" className="hover:bg-secondary transition-colors">
                                                {tag.name}
                                            </Badge>
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Like & Share */}
                        <div className="mt-6 sm:mt-8 pt-4 sm:pt-6 border-t">
                            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                                <p className="text-sm sm:text-base text-muted-foreground">
                                    Did you find this article helpful?
                                </p>
                                <div className="flex items-center gap-2">
                                    <CopyLinkButton postId={post.id} slug={post.slug} lang={lang} variant="outline" />
                                    <LikeButton postId={post.id} initialLikes={post.like_count} />
                                </div>
                            </div>
                        </div>

                        {/* Comments */}
                        <div className="mt-8 sm:mt-12">
                            <Suspense fallback={<CommentSectionSkeleton />}>
                                <CommentsWrapper postId={post.id} />
                            </Suspense>
                        </div>
                    </div>

                    {/* Reserved right-side space for future sidebar ads */}
                    <aside
                        className="hidden lg:block lg:sticky lg:top-24 min-h-[600px]"
                        aria-label="Sidebar"
                    />
                </div>

                {/* Related Posts */}
                {relatedPosts.length > 0 && (
                    <section className="mt-10 sm:mt-14 pt-8 border-t">
                        <h2 className="text-xl sm:text-2xl font-bold mb-4 sm:mb-6">Related Articles</h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                            {relatedPosts.map((relatedPost) => (
                                <PostCard key={relatedPost.id} post={relatedPost} lang={lang} />
                            ))}
                        </div>
                    </section>
                )}
            </article>


        </>
    )
}
