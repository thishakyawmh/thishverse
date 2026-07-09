import Link from "next/link"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { PostCard } from "@/components/post-card"
import { createClient } from "@/lib/supabase/server"
import { getLanguageConfig, type Language } from "@/lib/language"
import { ArrowRight, Sparkles, TrendingUp, Zap, BookOpen, Globe } from "lucide-react"
import { transformGoogleDriveUrl } from "@/lib/utils"

export const revalidate = 3600 // Revalidate at most once per hour

async function getFeaturedPosts(lang: Language) {
    const supabase = await createClient()

    const { data } = await supabase
        .from("posts")
        .select(`
            *,
            author:profiles(full_name, avatar_url),
            categories:post_categories(category:categories(name, slug))
        `)
        .eq("status", "published")
        .eq("language", lang)
        .eq("is_featured", true)
        .order("published_at", { ascending: false })
        .limit(3)

    return (data || []).map(post => ({
        ...post,
        categories: post.categories?.map((c: any) => c.category) || []
    }))
}

async function getRecentPosts(lang: Language) {
    const supabase = await createClient()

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
    const supabase = await createClient()
    const { data } = await supabase
        .from("categories")
        .select("*")
        .order("name")
    return data || []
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
    const sidePosts = featuredPosts.slice(1, 3)

    return (
        <div className="min-h-screen">
            {/* Hero Section */}
            <section className="relative border-b py-8 md:py-12 bg-muted/10">
                <div className="container mx-auto px-6 md:px-8">
                    <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-6 lg:gap-10 items-center">
                        {/* Hero Content - Left Aligned */}
                        <div className="text-left order-2 lg:order-1">
                            <Badge className="mb-3 px-3 py-1 bg-primary/10 text-primary border-none shadow-none rounded-lg text-xs font-semibold w-fit">
                                <span className="uppercase tracking-wider">
                                    {isSriLankan ? "Decoding the Unknown" : "Decoding the Unknown"}
                                </span>
                            </Badge>

                            <h1 className="text-[clamp(1.25rem,6.5vw,1.875rem)] sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-bold tracking-tight mb-3 wrap-break-word" style={{ fontFamily: 'var(--font-poppins), sans-serif' }}>
                                <span className="whitespace-nowrap">
                                    <span className="opacity-90 leading-tight">Welcome to </span>
                                    <span className="gradient-text">ThishVerse</span>
                                </span>
                            </h1>

                            <p className="text-base sm:text-lg lg:text-xl text-muted-foreground max-w-2xl mb-5 leading-relaxed font-normal">
                                {isSriLankan
                                    ? "Unlocking the world's best tech secrets for Sri Lanka."
                                    : "Discovering the hidden corners of modern technology."
                                }
                            </p>

                            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-start gap-3 w-full sm:w-fit">
                                <Button asChild className="rounded-full w-full sm:w-auto px-6 py-3.5 sm:h-14 sm:px-10 text-sm sm:text-base font-semibold transition-all shadow-none">
                                    <Link href={`/${lang}/posts`}>
                                        Start Reading
                                    </Link>
                                </Button>
                                <Button variant="outline" className="rounded-full w-full sm:w-auto px-6 py-3.5 sm:h-14 sm:px-10 text-sm sm:text-base font-semibold transition-all border-border shadow-none">
                                    <Link href={`/${lang}/about`}>
                                        Our Story
                                    </Link>
                                </Button>
                            </div>
                        </div>

                        {/* Hero Image - Right Side */}
                        <div className="relative order-1 lg:order-2 flex justify-center lg:justify-start items-center">
                            <div className="relative w-full max-w-[400px] lg:max-w-[500px]">
                                <div className="relative w-full overflow-hidden flex justify-center lg:justify-start">
                                    <Image
                                        src="/images/hero.webp"
                                        alt="ThishVerse Hero"
                                        width={800}
                                        height={800}
                                        unoptimized
                                        sizes="(max-width: 1024px) 100vw, 500px"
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
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-6 sm:mt-8">
                            {/* Main Featured Post */}
                            <div className="lg:col-span-8 group">
                                {heroPost ? (
                                    <Link href={`/${lang}/posts/${heroPost.slug}`} className="block overflow-hidden rounded-2xl bg-card border border-border/80 shadow-xs hover:shadow-md hover:border-primary/20 transition-all duration-300">
                                        <div className="relative aspect-video w-full overflow-hidden border-b border-border/50">
                                            {heroPost.cover_image_url ? (
                                                <Image
                                                    src={transformGoogleDriveUrl(heroPost.cover_image_url)}
                                                    alt={heroPost.title}
                                                    fill
                                                    sizes="(max-width: 1024px) 100vw, 66vw"
                                                    className="object-cover transition-transform duration-500 group-hover:scale-103"
                                                    priority
                                                />
                                            ) : (
                                                <div className="absolute inset-0 bg-linear-to-br from-primary/20 via-purple-500/15 to-accent/20" />
                                            )}
                                            <div className="absolute top-4 left-4">
                                                <Badge className="bg-primary text-primary-foreground px-3 py-1 rounded-lg font-semibold text-xs border-0 shadow-none">
                                                    Featured
                                                </Badge>
                                            </div>
                                        </div>

                                        <div className="p-6 sm:p-8">
                                            {heroPost.categories?.[0] && (
                                                <span className="text-xs font-semibold text-primary uppercase tracking-wider mb-2 block">
                                                    {heroPost.categories[0].name}
                                                </span>
                                            )}
                                            <h2 className="text-xl sm:text-2xl font-bold mb-3 line-clamp-2 leading-tight group-hover:text-primary transition-colors">
                                                {heroPost.title}
                                            </h2>
                                            <p className="text-muted-foreground line-clamp-2 mb-4 text-sm sm:text-base leading-relaxed">
                                                {heroPost.excerpt}
                                            </p>
                                            <div className="flex items-center gap-3 text-xs text-muted-foreground mt-4">
                                                {heroPost.author && (
                                                    <div className="flex items-center gap-2">
                                                        <Avatar className="h-6 w-6">
                                                            <AvatarImage src={heroPost.author.avatar_url || ""} />
                                                            <AvatarFallback>{heroPost.author.full_name?.charAt(0) || "A"}</AvatarFallback>
                                                        </Avatar>
                                                        <span className="font-medium text-foreground">
                                                            {heroPost.author.full_name}
                                                        </span>
                                                    </div>
                                                )}
                                                <span>•</span>
                                                <span>
                                                    {new Date(heroPost.published_at!).toLocaleDateString()}
                                                </span>
                                            </div>
                                        </div>
                                    </Link>
                                ) : (
                                    <div className="relative aspect-video bg-muted/20 rounded-2xl flex items-center justify-center border border-dashed border-border">
                                        <p className="text-muted-foreground font-semibold text-sm">No featured content yet</p>
                                    </div>
                                )}
                            </div>

                            {/* Side Featured Posts */}
                            <div className="lg:col-span-4 flex flex-col gap-4">
                                {sidePosts.length > 0 ? (
                                    sidePosts.map((post) => (
                                        <Link
                                            key={post.id}
                                            href={`/${lang}/posts/${post.slug}`}
                                            className="group flex gap-4 p-4 rounded-2xl bg-card border border-border/80 hover:border-primary/20 transition-all duration-300"
                                        >
                                            <div className="relative w-24 h-24 rounded-lg overflow-hidden shrink-0">
                                                {post.cover_image_url ? (
                                                    <Image
                                                        src={transformGoogleDriveUrl(post.cover_image_url)}
                                                        alt={post.title}
                                                        fill
                                                        sizes="96px"
                                                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                                                    />
                                                ) : (
                                                    <div className="absolute inset-0 bg-primary/5" />
                                                )}
                                            </div>
                                            <div className="flex-1 flex flex-col justify-center min-w-0">
                                                {post.categories?.[0] && (
                                                    <span className="text-[10px] font-semibold uppercase tracking-wider text-primary mb-1">
                                                        {post.categories[0].name}
                                                    </span>
                                                )}
                                                <h3 className="text-sm sm:text-base font-bold line-clamp-2 leading-tight group-hover:text-primary transition-colors">
                                                    {post.title}
                                                </h3>
                                            </div>
                                        </Link>
                                    ))
                                ) : (
                                    <div className="flex-1 rounded-2xl bg-muted/10 border border-dashed border-border" />
                                )}
                                <Link
                                    href={`/${lang}/posts`}
                                    className="h-12 rounded-xl border border-border hover:bg-muted/50 flex items-center justify-center gap-2 transition-all mt-2"
                                >
                                    <span className="text-xs font-semibold text-foreground">View More Featured</span>
                                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                                </Link>
                            </div>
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
                        {categories.map((category) => (
                            <Link
                                key={category.id}
                                href={`/${lang}/category/${category.slug}`}
                                className="group relative p-5 rounded-xl bg-card border hover:border-primary/30 transition-all duration-200"
                            >
                                <div className="flex flex-col h-full justify-between">
                                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center group-hover:bg-primary transition-colors duration-250">
                                        <BookOpen className="h-5 w-5 text-primary group-hover:text-primary-foreground" />
                                    </div>
                                    <div className="mt-4">
                                        <h3 className="text-sm sm:text-base font-bold tracking-tight">{category.name}</h3>
                                        <p className="text-[10px] text-muted-foreground mt-0.5">Explore Stories</p>
                                    </div>
                                </div>
                            </Link>
                        ))}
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
