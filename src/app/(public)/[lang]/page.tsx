import Link from "next/link"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { PostCard } from "@/components/post-card"
import { FeaturedCarousel } from "@/components/featured-carousel"
import { createClient } from "@/lib/supabase/client"
import { getLanguageConfig, type Language } from "@/lib/language"
import { ArrowRight, Sparkles, TrendingUp, Zap, BookOpen, Globe, Cpu, Atom, Brain, Compass, Film, HeartPulse, type LucideIcon } from "lucide-react"

const CATEGORY_ICONS: Record<string, LucideIcon> = {
    technology: Cpu,
    science: Atom,
    business: TrendingUp,
    "mind-productivity": Brain,
    "history-mysteries": Compass,
    "media-culture": Film,
    "health-wellness": HeartPulse,
    "world-society": Globe,
}
import { transformGoogleDriveUrl } from "@/lib/utils"
import type { Metadata } from "next"

export const revalidate = 3600 // Revalidate at most once per hour

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    const { lang } = await params
    const isSriLankan = lang === "si"
    const title = isSriLankan
        ? "ThishVerse - Decoding the Unknown (Sri Lankan Edition)"
        : "ThishVerse - Decoding the Unknown"
    const description = isSriLankan
        ? "Explore deep dives, explainers, and stories across technology, science, business, history, psychology, and culture — Sri Lankan edition."
        : "Explore deep dives, explainers, and stories across technology, science, business, history, psychology, and culture — Global edition."
    const path = `/${lang}`

    return {
        title,
        description,
        alternates: {
            canonical: path,
            languages: {
                en: "/en",
                si: "/si",
                "x-default": "/en",
            },
        },
        openGraph: {
            title,
            description,
            url: path,
            locale: isSriLankan ? "si_LK" : "en_US",
        },
    }
}

async function getFeaturedPosts(lang: Language) {
    const supabase = createClient()

    const { data } = await supabase
        .from("posts")
        .select(`
            *,
            author:profiles(full_name, avatar_url),
            categories:post_categories(category:categories(name, slug))
        `)
        .eq("status", "published")
        .eq("language", lang)
        .eq("featured", true)
        .order("published_at", { ascending: false })
        .limit(5)

    return (data || []).map(post => ({
        ...post,
        categories: post.categories?.map((c: any) => c.category) || []
    }))
}

async function getRecentPosts(lang: Language) {
    const supabase = createClient()

    const { data } = await supabase
        .from("posts")
        .select(`
            *,
            author:profiles(full_name, avatar_url),
            categories:post_categories(category:categories(name, slug))
        `)
        .eq("status", "published")
        .eq("language", lang)
        .order("published_at", { ascending: false })
        .limit(6)

    return (data || []).map(post => ({
        ...post,
        categories: post.categories?.map((c: any) => c.category) || []
    }))
}

async function getCategories(lang: Language) {
    const supabase = createClient()
    const [{ data: categories }, { data: postCategories }] = await Promise.all([
        supabase
            .from("categories")
            .select("*")
            .order("name"),
        supabase
            .from("post_categories")
            .select(`
                category_id,
                post:posts!inner(id, status, language)
            `)
            .eq("post.status", "published")
            .eq("post.language", lang)
    ])

    const countsMap: Record<string, number> = {}
    if (postCategories) {
        for (const item of postCategories) {
            if (item.category_id) {
                countsMap[item.category_id] = (countsMap[item.category_id] || 0) + 1
            }
        }
    }

    return (categories || []).map((category: any) => ({
        ...category,
        post_count: countsMap[category.id] || 0
    }))
}

async function getTotalPostsCount(lang: Language) {
    const supabase = createClient()
    const { count } = await supabase
        .from("posts")
        .select("*", { count: "exact", head: true })
        .eq("status", "published")
        .eq("language", lang)

    return count || 0
}

export default async function HomePage({ params }: { params: Promise<{ lang: string }> }) {
    const { lang } = await params
    const langConfig = getLanguageConfig(lang as Language)
    const isSriLankan = lang === "si"

    const [featuredPosts, recentPosts, categories, totalPostsCount] = await Promise.all([
        getFeaturedPosts(lang as Language),
        getRecentPosts(lang as Language),
        getCategories(lang as Language),
        getTotalPostsCount(lang as Language),
    ])

    const heroPost = featuredPosts[0]

    return (
        <div className="min-h-screen animate-page-fade">
            {/* Hero Section */}
            <section className="relative border-b pt-8 pb-16 sm:pt-12 sm:pb-24 lg:pt-14 lg:pb-32 bg-muted/10">
                <div className="container mx-auto px-8">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
                        {/* Hero Content - Left Aligned */}
                        <div className="text-left order-2 lg:order-1 flex flex-col justify-center">
                            <div className="flex flex-wrap items-center gap-2.5 mb-4">
                                <Badge className="px-4 py-1.5 bg-primary/10 text-primary border-none shadow-none rounded-lg text-xs sm:text-sm font-semibold w-fit">
                                    <span className="uppercase tracking-wider">
                                        {isSriLankan ? "Decoding the Unknown" : "Decoding the Unknown"}
                                    </span>
                                </Badge>
                                <Badge variant="outline" className="px-3 py-1.5 rounded-lg text-xs font-semibold border-border bg-background/80 backdrop-blur-xs flex items-center gap-1.5 shadow-none text-foreground">
                                    <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                    <span>
                                        {totalPostsCount < 10 ? `0${totalPostsCount}` : totalPostsCount} {isSriLankan ? (totalPostsCount === 1 ? "Story" : "Stories") : (totalPostsCount === 1 ? "Story" : "Stories")}
                                    </span>
                                </Badge>
                            </div>

                            <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl xl:text-8xl font-bold tracking-tight mb-4 wrap-break-word leading-[1.1]" style={{ fontFamily: 'var(--font-google-sans), sans-serif' }}>
                                <span className="opacity-90">Welcome to </span>
                                <span className="gradient-text">ThishVerse</span>
                            </h1>

                            <p className="text-base sm:text-lg lg:text-xl text-muted-foreground max-w-2xl mb-8 leading-relaxed font-normal">
                                Exploring the world beyond the obvious.
                            </p>

                            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-start gap-4 w-full sm:w-fit">
                                <Button asChild className="rounded-full w-full sm:w-auto px-8 py-4 sm:h-16 sm:px-12 text-base sm:text-lg font-semibold transition-all shadow-none">
                                    <Link href={`/${lang}/posts`}>
                                        Start Reading
                                    </Link>
                                </Button>
                                <Button asChild variant="outline" className="rounded-full w-full sm:w-auto px-8 py-4 sm:h-16 sm:px-12 text-base sm:text-lg font-semibold transition-all border-border shadow-none">
                                    <Link href={`/${lang}/about`}>
                                        Our Story
                                    </Link>
                                </Button>
                            </div>
                        </div>

                        {/* Hero Image - Right Side */}
                        <div className="relative order-1 lg:order-2 flex justify-center lg:justify-end items-center">
                            <div className="relative w-full max-w-[450px] md:max-w-[550px] lg:max-w-[650px] xl:max-w-[700px]">
                                <div className="relative w-full overflow-hidden flex justify-center lg:justify-end">
                                    <Image
                                        src="/images/hero.webp"
                                        alt="ThishVerse Hero"
                                        width={1000}
                                        height={1000}
                                        unoptimized
                                        sizes="(max-width: 1024px) 100vw, 700px"
                                        className="h-auto w-full object-contain select-none pointer-events-none"
                                        priority
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Featured & Latest Content (Only show if there are posts) */}
            <section className="pt-10 sm:pt-12 pb-20 sm:pb-24">
                <div className="container mx-auto px-8">
                    {(heroPost || recentPosts.length > 0) && (
                        <div className="flex flex-col gap-8 mt-6 sm:mt-8">
                            {/* Section Header */}
                            <div className="mb-8 sm:mb-10">
                                <Badge className="mb-2 bg-primary/10 text-primary border-none shadow-none rounded-md text-[10px] font-semibold">Spotlight</Badge>
                                <h2 className="text-xl sm:text-3xl font-bold tracking-tight">
                                    {featuredPosts.length > 1 ? (
                                        <>Featured <span className="gradient-text">Stories</span></>
                                    ) : (
                                        <>Featured <span className="gradient-text">Story</span></>
                                    )}
                                </h2>
                            </div>

                            {/* Featured Carousel */}
                            <FeaturedCarousel posts={featuredPosts} lang={lang} />
                        </div>
                    )}
                </div>
            </section>

            {/* Categories Section */}
            <section className="py-12 sm:py-16 bg-muted/10 border-b">
                <div className="container mx-auto px-8">
                    <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between mb-8 sm:mb-10 gap-4">
                        <div className="max-w-xl">
                            <Badge className="mb-2 bg-primary/10 text-primary border-none shadow-none rounded-md text-[10px] font-semibold">Explore</Badge>
                            <h2 className="text-xl sm:text-3xl font-bold tracking-tight">
                                What's on your <span className="gradient-text">Mind?</span>
                            </h2>
                        </div>
                        <Button asChild variant="ghost" className="font-semibold text-xs text-primary hover:bg-primary/5 p-2 rounded-lg">
                            <Link href={`/${lang}/posts`}>
                                Explore Categories <ChevronRight className="ml-1 h-3 w-3" />
                            </Link>
                        </Button>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
                        {categories.map((category) => {
                            const count = typeof category.post_count === "number" ? category.post_count : (category.post_count?.[0]?.count || 0)
                            const displayCount = count < 10 ? `0${count}` : count
                            const CategoryIcon = CATEGORY_ICONS[category.slug] || BookOpen
                            return (
                                <Link
                                    key={category.id}
                                    href={`/${lang}/category/${category.slug}`}
                                    className="group relative p-5 rounded-xl bg-card border hover:border-primary/30 transition-all duration-200 overflow-hidden"
                                >
                                    <div className="flex flex-col h-full justify-between relative z-10">
                                        <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center group-hover:bg-primary transition-colors duration-250">
                                            <CategoryIcon className="h-5 w-5 text-primary group-hover:text-primary-foreground" />
                                        </div>
                                        <div className="mt-4">
                                            <h3 className="text-sm sm:text-base font-bold tracking-tight">{category.name}</h3>
                                            <p className="text-[10px] text-muted-foreground mt-0.5">Explore Stories</p>
                                        </div>
                                    </div>
                                    <span className="absolute bottom-1 right-3 text-5xl sm:text-6xl font-black text-muted-foreground/5 select-none pointer-events-none group-hover:text-primary/10 transition-colors duration-300">
                                        {displayCount}
                                    </span>
                                </Link>
                            )
                        })}
                    </div>
                </div>
            </section>

            {/* Latest Content */}
            <section className="py-12 sm:py-16">
                <div className="container mx-auto px-8">
                    <div className="mb-8 sm:mb-12 flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
                        <div className="max-w-2xl">
                            <Badge className="mb-2 bg-primary/10 text-primary border-none shadow-none rounded-md text-[10px] font-semibold">Feed</Badge>
                            <h2 className="text-xl sm:text-3xl font-bold tracking-tight">
                                Latest <span className="gradient-text">Updates</span>
                            </h2>
                            <p className="text-muted-foreground mt-2 text-sm sm:text-base max-w-lg">
                                Fresh stories, deep dives, and clear explainers across everything worth knowing.
                            </p>
                        </div>
                        <Button asChild variant="outline" className="rounded-lg px-4 py-2 text-xs font-semibold border-border shadow-none">
                            <Link href={`/${lang}/posts`}>
                                View Archive
                            </Link>
                        </Button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
                        {recentPosts.length > 0 ? (
                            recentPosts.map((post) => (
                                <PostCard key={post.id} post={post} lang={lang} />
                            ))
                        ) : (
                            <div className="col-span-full py-12 text-center border rounded-xl bg-muted/5">
                                <Sparkles className="h-8 w-8 text-primary/30 mx-auto mb-3 animate-pulse" />
                                <p className="text-muted-foreground text-sm font-medium">New stories are landing soon. Stay tuned!</p>
                            </div>
                        )}
                    </div>
                </div>
            </section>
        </div>
    )
}

function ChevronRight({ className }: { className?: string }) {
    return (
        <svg
            className={className}
            fill="none"
            height="24"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            viewBox="0 0 24 24"
            width="24"
            xmlns="http://www.w3.org/2000/svg"
        >
            <polyline points="9 18 15 12 9 6" />
        </svg>
    )
}
