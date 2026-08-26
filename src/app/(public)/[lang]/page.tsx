import Link from "next/link"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { PostCard } from "@/components/post-card"
import { createClient } from "@/lib/supabase/client"
import { getLanguageConfig, type Language } from "@/lib/language"
import { ArrowRight, Sparkles, TrendingUp, Zap, BookOpen, Globe } from "lucide-react"
import { transformGoogleDriveUrl } from "@/lib/utils"

export const revalidate = 3600 // Revalidate at most once per hour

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
        .limit(1)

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

async function getCategories() {
    const supabase = createClient()
    const { data } = await supabase
        .from("categories")
        .select(`
            *,
            post_count:post_categories(count)
        `)
        .order("name")
    return (data || []) as any[]
}

export default async function HomePage({ params }: { params: Promise<{ lang: string }> }) {
    const { lang } = await params
    const langConfig = getLanguageConfig(lang as Language)
    const isSriLankan = lang === "si"

    const [featuredPosts, recentPosts, categories] = await Promise.all([
        getFeaturedPosts(lang as Language),
        getRecentPosts(lang as Language),
        getCategories(),
    ])

    const heroPost = featuredPosts[0]

    return (
        <div className="min-h-screen animate-page-fade">
            {/* Hero Section */}
            <section className="relative border-b pt-8 pb-16 sm:pt-12 sm:pb-24 lg:pt-14 lg:pb-32 bg-muted/10">
                <div className="container mx-auto px-6 md:px-8">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
                        {/* Hero Content - Left Aligned */}
                        <div className="text-left order-2 lg:order-1 flex flex-col justify-center">
                            <Badge className="mb-4 px-4 py-1.5 bg-primary/10 text-primary border-none shadow-none rounded-lg text-xs sm:text-sm font-semibold w-fit">
                                <span className="uppercase tracking-wider">
                                    {isSriLankan ? "Decoding the Unknown" : "Decoding the Unknown"}
                                </span>
                            </Badge>

                            <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl xl:text-8xl font-bold tracking-tight mb-4 wrap-break-word leading-[1.1]" style={{ fontFamily: 'var(--font-poppins), sans-serif' }}>
                                <span className="opacity-90">Welcome to </span>
                                <span className="gradient-text">ThishVerse</span>
                            </h1>

                            <p className="text-base sm:text-lg lg:text-xl text-muted-foreground max-w-2xl mb-8 leading-relaxed font-normal">
                                {isSriLankan
                                    ? "Unlocking the world's best tech secrets for Sri Lanka."
                                    : "Discovering the hidden corners of modern technology."
                                }
                            </p>

                            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-start gap-4 w-full sm:w-fit">
                                <Button asChild className="rounded-full w-full sm:w-auto px-8 py-4 sm:h-16 sm:px-12 text-base sm:text-lg font-semibold transition-all shadow-none">
                                    <Link href={`/${lang}/posts`}>
                                        Start Reading
                                    </Link>
                                </Button>
                                <Button variant="outline" className="rounded-full w-full sm:w-auto px-8 py-4 sm:h-16 sm:px-12 text-base sm:text-lg font-semibold transition-all border-border shadow-none">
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
                <div className="container mx-auto px-6 md:px-8">
                    {(heroPost || recentPosts.length > 0) && (
                        <div className="flex flex-col gap-8 mt-6 sm:mt-8">
                            {/* Section Header */}
                            <div className="flex items-center gap-2 border-b pb-4 border-border/40">
                                <Sparkles className="h-5 w-5 text-primary animate-pulse" />
                                <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
                                    Featured <span className="gradient-text">Story</span>
                                </h2>
                            </div>

                            {/* Main Hero Split Post */}
                            {heroPost ? (
                                <div className="relative overflow-hidden rounded-3xl border border-border/50 bg-linear-to-br from-card via-card to-primary/5 p-6 sm:p-8 lg:p-10 shadow-xs hover:shadow-md transition-all duration-300 group/hero">
                                    {/* Ambient Glow behind image on hover */}
                                    <div className="absolute top-1/2 right-0 -translate-y-1/2 w-72 h-72 bg-primary/10 rounded-full blur-3xl opacity-0 group-hover/hero:opacity-100 transition-opacity duration-700 pointer-events-none" />

                                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center relative z-10">
                                        {/* Left Side: Typography */}
                                        <div className="lg:col-span-6 flex flex-col items-start order-2 lg:order-1">
                                            {/* Category & Badge */}
                                            <div className="flex items-center gap-2 mb-4">
                                                {heroPost.categories?.[0] && (
                                                    <span className="category-badge">
                                                        {heroPost.categories[0].name}
                                                    </span>
                                                )}
                                                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest bg-muted px-2 py-0.5 rounded-sm">
                                                    Spotlight
                                                </span>
                                            </div>
                                            
                                            {/* Title */}
                                            <Link href={`/${lang}/posts/${heroPost.slug}`}>
                                                <h2 className="text-2xl sm:text-3xl lg:text-4xl xl:text-5xl font-black tracking-tight mb-4 text-foreground group-hover/hero:text-primary transition-colors duration-300 leading-tight">
                                                    {heroPost.title}
                                                </h2>
                                            </Link>
                                            
                                            {/* Excerpt */}
                                            <p className="text-muted-foreground/90 text-sm sm:text-base leading-relaxed mb-8 line-clamp-3 sm:line-clamp-4">
                                                {heroPost.excerpt}
                                            </p>
                                            
                                            {/* Meta Row & CTA */}
                                            <div className="flex flex-wrap items-center justify-between w-full gap-4 pt-6 border-t border-border/50">
                                                {heroPost.author && (
                                                    <div className="flex items-center gap-3">
                                                        <Avatar className="h-10 w-10 ring-2 ring-primary/20">
                                                            <AvatarImage src={heroPost.author.avatar_url || ""} />
                                                            <AvatarFallback>{heroPost.author.full_name?.charAt(0) || "A"}</AvatarFallback>
                                                        </Avatar>
                                                        <div className="flex flex-col">
                                                            <span className="text-sm font-semibold text-foreground">
                                                                {heroPost.author.full_name}
                                                            </span>
                                                            <span className="text-xs text-muted-foreground">
                                                                {new Date(heroPost.published_at!).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                                                            </span>
                                                        </div>
                                                    </div>
                                                )}
                                                
                                                <Button asChild className="btn-gradient shadow-xs hover:shadow-md hover:scale-102 transition-all duration-200 px-5 py-2.5 rounded-full text-xs font-semibold">
                                                    <Link href={`/${lang}/posts/${heroPost.slug}`} className="inline-flex items-center gap-2 group/btn">
                                                        Read Full Story 
                                                        <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover/btn:translate-x-1" />
                                                    </Link>
                                                </Button>
                                            </div>
                                        </div>

                                        {/* Right Side: Cover Image */}
                                        <div className="lg:col-span-6 order-1 lg:order-2">
                                            <Link href={`/${lang}/posts/${heroPost.slug}`} className="block relative aspect-video w-full overflow-hidden rounded-2xl border border-border/80 shadow-md group-hover/hero:shadow-xl group-hover/hero:border-primary/20 transition-all duration-500 bg-muted/20">
                                                {heroPost.cover_image_url ? (
                                                    <Image
                                                        src={transformGoogleDriveUrl(heroPost.cover_image_url)}
                                                        alt={heroPost.title}
                                                        fill
                                                        sizes="(max-width: 1024px) 100vw, 55vw"
                                                        className="object-cover transition-transform duration-700 group-hover/hero:scale-103"
                                                        priority
                                                    />
                                                ) : (
                                                    <div className="absolute inset-0 bg-linear-to-br from-primary/20 via-purple-500/15 to-accent/20" />
                                                )}
                                            </Link>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="relative aspect-video bg-muted/20 rounded-2xl flex items-center justify-center border border-dashed border-border">
                                    <p className="text-muted-foreground font-semibold text-sm">No featured content yet</p>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </section>

            {/* Categories Section */}
            <section className="py-12 sm:py-16 bg-muted/10 border-b">
                <div className="container mx-auto px-6 md:px-8">
                    <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between mb-8 sm:mb-10 gap-4">
                        <div className="max-w-xl">
                            <Badge className="mb-2 bg-primary/10 text-primary border-none shadow-none rounded-md text-[10px] font-semibold">Explore</Badge>
                            <h2 className="text-xl sm:text-3xl font-bold tracking-tight">
                                What's on your <span className="gradient-text">Mind?</span>
                            </h2>
                        </div>
                        <Button variant="ghost" className="font-semibold text-xs text-primary hover:bg-primary/5 p-2 rounded-lg">
                            Explore Categories <ChevronRight className="ml-1 h-3 w-3" />
                        </Button>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
                        {categories.map((category) => {
                            const count = category.post_count?.[0]?.count || 0
                            const displayCount = count < 10 ? `0${count}` : count
                            return (
                                <Link
                                    key={category.id}
                                    href={`/${lang}/category/${category.slug}`}
                                    className="group relative p-5 rounded-xl bg-card border hover:border-primary/30 transition-all duration-200 overflow-hidden"
                                >
                                    <div className="flex flex-col h-full justify-between relative z-10">
                                        <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center group-hover:bg-primary transition-colors duration-250">
                                            <BookOpen className="h-5 w-5 text-primary group-hover:text-primary-foreground" />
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
                <div className="container mx-auto px-6 md:px-8">
                    <div className="mb-8 sm:mb-12 flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
                        <div className="max-w-2xl">
                            <Badge className="mb-2 bg-primary/10 text-primary border-none shadow-none rounded-md text-[10px] font-semibold">Feed</Badge>
                            <h2 className="text-xl sm:text-3xl font-bold tracking-tight">
                                Latest <span className="gradient-text">Updates</span>
                            </h2>
                            <p className="text-muted-foreground mt-2 text-sm sm:text-base max-w-lg">
                                Fresh stories, deep dives, and tutorials straight from the universe of tech.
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
