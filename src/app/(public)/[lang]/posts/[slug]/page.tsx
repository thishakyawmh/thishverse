import { notFound } from "next/navigation"
import Image from "next/image"
import Link from "next/link"
import { Suspense } from "react"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Separator } from "@/components/ui/separator"
import { MarkdownRenderer } from "@/components/markdown-renderer"
import { TableOfContents } from "@/components/table-of-contents"
import { ViewTracker } from "@/components/view-tracker"
import { LikeButton } from "@/components/like-button"
import { CopyLinkButton } from "@/components/copy-link-button"
import { CommentSection, CommentSectionSkeleton } from "@/components/comment-section"
import { PostCard } from "@/components/post-card"
import { ImageCarousel } from "@/components/image-carousel"
import { createClient } from "@/lib/supabase/server"
import { formatDate, getReadingTime } from "@/lib/utils"
import { Eye, Clock, Calendar, ArrowLeft } from "lucide-react"
import type { Metadata } from "next"
import type { Comment, Profile } from "@/lib/types"

export const revalidate = 3600 // Revalidate at most once per hour

interface PostPageProps {
    params: Promise<{ slug: string; lang: string }>
}

async function getPost(slug: string) {
    const supabase = await createClient()

    const { data: post } = await supabase
        .from("posts")
        .select(`
      *,
      author:profiles!posts_author_id_fkey(id, full_name, avatar_url, email),
      categories:post_categories(category:categories(*)),
      tags:post_tags(tag:tags(*))
    `)
        .eq("slug", slug)
        .eq("status", "published")
        .single()

    if (!post) return null

    // Get stats
    const [viewsResult, likesResult] = await Promise.all([
        supabase.from("post_views").select("id", { count: "exact" }).eq("post_id", post.id),
        supabase.from("post_likes").select("id", { count: "exact" }).eq("post_id", post.id),
    ])

    return {
        ...post,
        categories: post.categories?.map((pc: { category: unknown }) => pc.category) || [],
        tags: post.tags?.map((pt: { tag: unknown }) => pt.tag) || [],
        view_count: viewsResult.count || 0,
        like_count: likesResult.count || 0,
    }
}

async function getComments(postId: string) {
    const supabase = await createClient()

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

async function getRelatedPosts(postId: string, lang: string) {
    const supabase = await createClient()

    const { data } = await supabase
        .from("posts")
        .select(`
      *,
      categories:post_categories(category:categories(*))
    `)
        .eq("status", "published")
        .eq("language", lang)
        .neq("id", postId)
        .order("published_at", { ascending: false })
        .limit(3)

    return (data || []).map(post => ({
        ...post,
        categories: post.categories?.map((pc: { category: unknown }) => pc.category) || [],
    }))
}

export async function generateMetadata({ params }: PostPageProps): Promise<Metadata> {
    const { slug } = await params
    const post = await getPost(slug)

    if (!post) {
        return { title: "Post Not Found" }
    }

    return {
        title: post.title,
        description: post.excerpt || "",
        openGraph: {
            title: post.title,
            description: post.excerpt || "",
            type: "article",
            publishedTime: post.published_at || undefined,
            authors: post.author?.full_name ? [post.author.full_name] : undefined,
            images: post.cover_image_url ? [post.cover_image_url] : undefined,
        },
        twitter: {
            card: "summary_large_image",
            title: post.title,
            description: post.excerpt || "",
            images: post.cover_image_url ? [post.cover_image_url] : undefined,
        },
    }
}

async function CommentsWrapper({ postId }: { postId: string }) {
    const comments = await getComments(postId)
    return <CommentSection postId={postId} initialComments={comments} />
}

export default async function PostPage({ params }: PostPageProps) {
    const { slug, lang } = await params
    const post = await getPost(slug)

    if (!post) {
        notFound()
    }

    const readingTime = getReadingTime(post.content)
    const relatedPosts = await getRelatedPosts(post.id, lang)

    // Structured data for SEO
    const structuredData = {
        "@context": "https://schema.org",
        "@type": "Article",
        headline: post.title,
        description: post.excerpt,
        image: post.cover_image_url,
        datePublished: post.published_at,
        dateModified: post.updated_at,
        author: {
            "@type": "Person",
            name: post.author?.full_name || "ThishVerse",
        },
        publisher: {
            "@type": "Organization",
            name: "ThishVerse",
        },
    }

    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
            />
            <ViewTracker postId={post.id} />

            <article className="container mx-auto px-6 md:px-8 py-6 sm:py-8 md:py-12 wrap-break-word">
                {/* Back link */}
                <Link
                    href={`/${lang}/posts`}
                    className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-4 sm:mb-6 transition-colors text-sm sm:text-base"
                >
                    <ArrowLeft className="h-4 w-4" />
                    Back to all posts
                </Link>

                <div className="flex flex-col lg:flex-row gap-6 lg:gap-8">
                    {/* Main Content */}
                    <div className="flex-1 min-w-0 max-w-3xl">
                        {/* Header */}
                        <header className="mb-6 sm:mb-8">
                            {/* Categories */}
                            {post.categories && post.categories.length > 0 && (
                                <div className="flex flex-wrap gap-2 mb-3 sm:mb-4">
                                    {post.categories.map((category: { id: string; name: string; slug: string }) => (
                                        <Link key={category.id} href={`/category/${category.slug}`}>
                                            <Badge variant="secondary" className="hover:bg-primary hover:text-primary-foreground transition-colors text-xs sm:text-sm">
                                                {category.name}
                                            </Badge>
                                        </Link>
                                    ))}
                                </div>
                            )}

                            {/* Title */}
                            <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-semibold tracking-tight mb-3 sm:mb-4 wrap-break-word">
                                {post.title}
                            </h1>

                            {/* Excerpt */}
                            {post.excerpt && (
                                <p className="text-base sm:text-lg md:text-xl text-muted-foreground mb-4 sm:mb-6">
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

                                <div className="flex items-center gap-1">
                                    <Eye className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                                    {post.view_count} views
                                </div>
                            </div>
                        </header>

                        <div className="lg:hidden mb-6">
                            <TableOfContents content={post.content} />
                        </div>



                        {/* Cover Image */}
                        {post.cover_image_url && (
                            <div className="relative aspect-video mb-8 rounded-xl overflow-hidden">
                                <Image
                                    src={post.cover_image_url}
                                    alt={post.title}
                                    fill
                                    className="object-cover"
                                    priority
                                    sizes="(max-width: 768px) 100vw, 720px"
                                />
                            </div>
                        )}

                        {/* Content */}
                        <MarkdownRenderer content={post.content} />

                        {/* Tags */}
                        {post.tags && post.tags.length > 0 && (
                            <div className="mt-8 pt-6 border-t">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-sm text-muted-foreground">Tags:</span>
                                    {post.tags.map((tag: { id: string; name: string; slug: string }) => (
                                        <Link key={tag.id} href={`/tag/${tag.slug}`}>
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
                                    <CopyLinkButton postId={post.id} variant="outline" />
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



                        {/* Related Posts */}
                        {relatedPosts.length > 0 && (
                            <section className="mt-8 sm:mt-12">
                                <h2 className="text-xl sm:text-2xl font-bold mb-4 sm:mb-6">Related Articles</h2>
                                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
                                    {relatedPosts.map((relatedPost) => (
                                        <PostCard key={relatedPost.id} post={relatedPost} lang={lang} />
                                    ))}
                                </div>
                            </section>
                        )}
                    </div>

                    {/* Sidebar - desktop only */}
                    <aside className="hidden lg:block w-72 xl:w-80 shrink-0">
                        <div className="sticky top-24 space-y-6">
                            <TableOfContents content={post.content} />
                        </div>
                    </aside>
                </div>
            </article>


        </>
    )
}
