import { Suspense } from "react"
import { PostCard } from "@/components/post-card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { createClient } from "@/lib/supabase/server"
import { Search, Filter } from "lucide-react"
import Link from "next/link"
import type { Metadata } from "next"
import { getLanguageConfig } from "@/lib/language"

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    const { lang } = await params
    const currentLang = lang || "en"
    const path = `/${currentLang}/posts`

    return {
        title: "All Posts",
        description: "Browse deeply researched articles, explainers, and stories across technology, science, business, history, and culture on ThishVerse.",
        alternates: {
            canonical: path,
            languages: {
                en: "/en/posts",
                si: "/si/posts",
                "x-default": "/en/posts",
            },
        },
        openGraph: {
            title: "All Posts | ThishVerse",
            description: "Browse deeply researched articles, explainers, and stories across technology, science, business, history, and culture on ThishVerse.",
            url: path,
            locale: currentLang === "si" ? "si_LK" : "en_US",
        },
    }
}

interface PostsPageProps {
    searchParams: Promise<{ q?: string; category?: string; tag?: string }>
    params: Promise<{ lang: string }>
}

async function getPosts(lang: string, searchQuery?: string, categorySlug?: string, tagSlug?: string) {
    const supabase = await createClient()

    let query = supabase
        .from("posts")
        .select(`
      *,
      author:profiles!posts_author_id_fkey(id, full_name, avatar_url),
      categories:post_categories(category:categories(*)),
      tags:post_tags(tag:tags(*))
    `)
        .eq("status", "published")
        .eq("language", lang)
        .order("published_at", { ascending: false })

    if (searchQuery) {
        query = query.or(`title.ilike.%${searchQuery}%,excerpt.ilike.%${searchQuery}%,content.ilike.%${searchQuery}%`)
    }

    const { data } = await query

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let posts = (data || []).map((post: any) => ({
        ...post,
        categories: post.categories?.map((pc: { category: unknown }) => pc.category) || [],
        tags: post.tags?.map((pt: { tag: unknown }) => pt.tag) || [],
    }))

    if (categorySlug) {
        posts = posts.filter(post =>
            post.categories.some((cat: { slug: string }) => cat.slug === categorySlug)
        )
    }

    if (tagSlug) {
        posts = posts.filter(post =>
            post.tags.some((tag: { slug: string }) => tag.slug === tagSlug)
        )
    }

    return posts
}

async function getCategories() {
    const supabase = await createClient()
    const { data } = await supabase.from("categories").select("*").order("name")
    return data || []
}

async function getTags() {
    const supabase = await createClient()
    const { data } = await supabase.from("tags").select("*").order("name")
    return data || []
}

function PostsGridSkeleton() {
    return (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="space-y-3">
                    <Skeleton className="h-48 w-full rounded-lg" />
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                </div>
            ))}
        </div>
    )
}

async function PostsGrid({ lang, searchQuery, categorySlug, tagSlug }: {
    lang: string
    searchQuery?: string
    categorySlug?: string
    tagSlug?: string
}) {
    const posts = await getPosts(lang, searchQuery, categorySlug, tagSlug)

    if (posts.length === 0) {
        return (
            <div className="text-center py-12">
                <p className="text-muted-foreground text-lg">
                    {searchQuery
                        ? `No articles found for "${searchQuery}"`
                        : "No articles found"}
                </p>
                <Button variant="link" asChild className="mt-2">
                    <Link href={`/${lang}/posts`}>Clear filters</Link>
                </Button>
            </div>
        )
    }

    return (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {posts.map((post) => (
                <PostCard key={post.id} post={post} lang={lang} />
            ))}
        </div>
    )
}

export default async function PostsPage({ searchParams, params }: PostsPageProps) {
    const { lang } = await params
    const resolvedSearchParams = await searchParams
    const { q: searchQuery, category: categorySlug, tag: tagSlug } = resolvedSearchParams
    const [categories, tags] = await Promise.all([getCategories(), getTags()])
    const langConfig = getLanguageConfig(lang)

    return (
        <div className="container mx-auto px-8 py-8 sm:py-12 wrap-break-word animate-page-fade">
            {/* Header */}
            <div className="mb-8 sm:mb-10">
                <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-2 sm:mb-3">
                    {categorySlug
                        ? `Posts in ${categories.find(c => c.slug === categorySlug)?.name || categorySlug}`
                        : tagSlug
                            ? `Posts tagged "${tags.find(t => t.slug === tagSlug)?.name || tagSlug}"`
                            : searchQuery
                                ? `Search results for "${searchQuery}"`
                                : "All Articles"}
                </h1>
                <div className="flex items-center gap-2">
                    <p className="text-muted-foreground">
                        Discover stories, deep dives, and clear explainers across every topic
                    </p>
                    <span className={`lang-badge text-[10px] whitespace-nowrap shrink-0 ${lang === "en" ? "lang-badge-en" : "lang-badge-si"}`}>
                        {langConfig.name}
                    </span>
                </div>
            </div>

            {/* Search and Filters */}
            <div className="mb-6 sm:mb-8 flex flex-col md:flex-row gap-3">
                <form action={`/${lang}/posts`} method="GET" className="flex-1 flex gap-2">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            name="q"
                            placeholder="Search articles..."
                            defaultValue={searchQuery}
                            className="pl-10 h-10 rounded-lg bg-card border-border/80"
                        />
                    </div>
                    <Button type="submit" className="px-5 h-10 rounded-lg font-semibold shadow-none">Search</Button>
                </form>
            </div>

            {/* Category Tags */}
            <div className="mb-6 sm:mb-8">
                <div className="flex items-center gap-2 mb-3">
                    <Filter className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="text-sm font-semibold">Categories</span>
                </div>
                <div className="flex flex-wrap gap-2">
                    <Link href={`/${lang}/posts`}>
                        <Badge
                            variant={!categorySlug ? "default" : "secondary"}
                            className="cursor-pointer text-xs rounded-lg px-3 py-1 shadow-none border-none font-medium"
                        >
                            All
                        </Badge>
                    </Link>
                    {categories.map((category) => (
                        <Link key={category.id} href={`/${lang}/posts?category=${category.slug}`}>
                            <Badge
                                variant={categorySlug === category.slug ? "default" : "secondary"}
                                className="cursor-pointer text-xs rounded-lg px-3 py-1 shadow-none border-none font-medium"
                            >
                                {category.name}
                            </Badge>
                        </Link>
                    ))}
                </div>
            </div>

            {/* Posts Grid */}
            <Suspense fallback={<PostsGridSkeleton />}>
                <PostsGrid
                    lang={lang}
                    searchQuery={searchQuery}
                    categorySlug={categorySlug}
                    tagSlug={tagSlug}
                />
            </Suspense>
        </div>
    )
}
