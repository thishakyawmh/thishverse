import Link from "next/link"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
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
            <section className="relative overflow-hidden hero-pattern starfield min-h-[85vh] flex flex-col items-center justify-center pt-8">
                {/* Background Glows */}
                <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-[120px] -z-1" />
                <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/20 rounded-full blur-[120px] -z-1" />
                
                <div className="container mx-auto px-6 md:px-8 relative z-10 py-12 sm:py-20">
                    <div className="grid grid-cols-1 lg:grid-cols-[1.3fr_1fr] gap-12 lg:gap-16 items-center">
                        {/* Hero Content - Left Aligned */}
                        <div className="text-left order-2 lg:order-1">
                            <Badge className="mb-6 px-5 py-2 rounded-full bg-primary/10 text-primary border-primary/20 hover:bg-primary/20 transition-all text-xs sm:text-sm backdrop-blur-md shadow-lg shadow-primary/5 w-fit">
                                <div className="relative h-4 w-4 mr-2.5">
                                    <Image 
                                        src="/images/logo.png" 
                                        alt="Logo" 
                                        fill 
                                        sizes="16px"
                                        className="object-contain animate-[spin_6s_linear_infinite]" 
                                    />
                                </div>
                                <span className="font-black uppercase tracking-widest leading-none">
                                    {isSriLankan ? "Tech for Sri Lanka" : "Connect with the Future"}
                                </span>
                            </Badge>

                            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black tracking-tighter mb-4 uppercase flex flex-col items-start gap-1 sm:gap-2 wrap-break-word" style={{ fontFamily: 'var(--font-poppins), sans-serif' }}>
                                <span className="opacity-90 leading-none">Welcome to</span>
                                <span className="gradient-text text-4xl sm:text-6xl md:text-7xl lg:text-8xl leading-none py-2 drop-shadow-xl whitespace-nowrap">
                                    ThishVerse
                                </span>
                            </h1>

                            <p className="text-base sm:text-lg md:text-xl text-muted-foreground max-w-xl mb-8 leading-relaxed font-medium">
                                {isSriLankan
                                    ? "තාක්ෂණික දැනුමෙන් ඔබව සන්නද්ධ කරමින්, ලොව සහ ශ්‍රී ලංකාව තාක්ෂණයෙන් යා කරයි."
                                    : "Empowering our community through tech knowledge. Bridging the world with Sri Lanka."
                                }
                            </p>

                            <div className="flex flex-col sm:flex-row items-center lg:items-start justify-start gap-4">
                                <Button asChild size="lg" className="h-auto rounded-full px-8 py-4 text-base font-black uppercase tracking-widest shadow-xl shadow-primary/20 hover:scale-105 transition-all w-full sm:w-auto">
                                    <Link href={`/${lang}/posts`}>
                                        Start Reading <ArrowRight className="ml-2 h-4 w-4" />
                                    </Link>
                                </Button>
                                <Button variant="outline" size="lg" className="h-auto rounded-full px-8 py-4 text-base font-black uppercase tracking-widest backdrop-blur-sm border-2 w-full sm:w-auto">
                                    <Link href={`/${lang}/about`}>
                                        Our Story
                                    </Link>
                                </Button>
                            </div>
                        </div>

                        {/* Hero Image - Right Side */}
                        <div className="relative order-1 lg:order-2 flex justify-center lg:justify-end items-center">
                            <div className="relative w-full max-w-[450px] sm:max-w-[550px] lg:max-w-[650px] group">
                                {/* Atmospheric Dual Glows */}
                                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-[80%] bg-primary/20 blur-[100px] -z-1 opacity-0 group-hover:opacity-100 transition-opacity duration-1000" />
                                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-[80%] bg-purple-500/10 blur-[120px] -z-1" />
                                
                                <div className="relative w-full h-full overflow-hidden flex justify-center lg:justify-end mask-[linear-gradient(to_bottom,black_85%,transparent_100%)]">
                                    <Image
                                        src="/images/hero.png"
                                        alt="ThishVerse Hero"
                                        width={1200}
                                        height={1200}
                                        unoptimized
                                        sizes="(max-width: 1024px) 100vw, 650px"
                                        className="h-auto w-full object-contain group-hover:scale-105 transition-transform duration-700 select-none pointer-events-none drop-shadow-[0_0_80px_rgba(var(--color-primary),0.3)]"
                                        priority
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Bottom Section Glow */}
                <div className="absolute bottom-0 left-0 right-0 h-32 bg-linear-to-t from-background via-background/80 to-transparent z-20" />
            </section>

            {/* Featured & Latest Content (Only show if there are posts) */}
            <section className="py-20 sm:py-24">
                <div className="container mx-auto px-6 md:px-8">
                    {(heroPost || recentPosts.length > 0) && (
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-12 sm:mt-24">
                            {/* Main Featured Post */}
                            <div className="lg:col-span-8 group">
                                {heroPost ? (
                                    <Link href={`/${lang}/posts/${heroPost.slug}`} className="block relative aspect-video overflow-hidden rounded-3xl sm:rounded-[3rem] shadow-2xl transition-all duration-700 bg-card/50 backdrop-blur-sm border border-border/50">
                                        {heroPost.cover_image_url ? (
                                            <Image
                                                src={transformGoogleDriveUrl(heroPost.cover_image_url)}
                                                alt={heroPost.title}
                                                fill
                                                sizes="(max-width: 1024px) 100vw, 66vw"
                                                className="object-cover transition-transform duration-700 group-hover:scale-105"
                                                priority
                                            />
                                        ) : (
                                            <div className="absolute inset-0 bg-linear-to-br from-primary/20 via-purple-500/15 to-accent/20" />
                                        )}
                                        <div className="absolute inset-0 bg-linear-to-t from-black/90 via-black/30 to-transparent" />

                                        <div className="absolute top-6 left-6 sm:top-8 sm:left-8">
                                            <Badge className="bg-primary text-primary-foreground px-4 py-2 rounded-xl shadow-xl shadow-primary/30 font-black uppercase tracking-widest">
                                                <Zap className="h-4 w-4 mr-2" />
                                                Featured
                                            </Badge>
                                        </div>

                                        <div className="absolute bottom-0 left-0 right-0 p-8 sm:p-12">
                                            {heroPost.categories?.[0] && (
                                                <span className="category-badge mb-4 bg-primary/20 text-primary-foreground backdrop-blur-md px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest">
                                                    {heroPost.categories[0].name}
                                                </span>
                                            )}
                                            <h2 className="text-2xl sm:text-4xl md:text-5xl font-black text-white mb-4 line-clamp-2 uppercase tracking-tighter group-hover:text-primary transition-colors leading-[0.9]">
                                                {heroPost.title}
                                            </h2>
                                            <p className="text-white/80 line-clamp-2 mb-6 text-lg font-medium max-w-xl">
                                                {heroPost.excerpt}
                                            </p>
                                            <div className="flex items-center gap-4">
                                                {heroPost.author && (
                                                    <div className="flex items-center gap-3">
                                                        <div className="h-10 w-10 rounded-full overflow-hidden ring-2 ring-white/20">
                                                            <Image
                                                                src={heroPost.author.avatar_url || "/images/default-avatar.png"}
                                                                alt={heroPost.author.full_name || "Author"}
                                                                width={40}
                                                                height={40}
                                                                className="object-cover h-auto"
                                                            />
                                                        </div>
                                                        <span className="text-white font-black uppercase tracking-widest text-xs">
                                                            {heroPost.author.full_name}
                                                        </span>
                                                    </div>
                                                )}
                                                <span className="h-1 w-1 rounded-full bg-white/30" />
                                                <span className="text-white/50 text-xs font-black uppercase tracking-widest">
                                                    {new Date(heroPost.published_at!).toLocaleDateString()}
                                                </span>
                                            </div>
                                        </div>
                                    </Link>
                                ) : (
                                    <div className="relative aspect-video bg-muted/20 rounded-3xl flex items-center justify-center border-2 border-dashed border-border/50">
                                        <p className="text-muted-foreground font-black uppercase tracking-widest">No featured content yet</p>
                                    </div>
                                )}
                            </div>

                            {/* Side Featured Posts */}
                            <div className="lg:col-span-4 flex flex-col gap-6">
                                {sidePosts.length > 0 ? (
                                    sidePosts.map((post) => (
                                        <Link
                                            key={post.id}
                                            href={`/${lang}/posts/${post.slug}`}
                                            className="group relative flex-1 overflow-hidden rounded-3xl sm:rounded-[2.5rem] bg-card/30 backdrop-blur-sm border border-border/50 hover:border-primary/30 transition-all duration-300"
                                        >
                                            {post.cover_image_url ? (
                                                <Image
                                                    src={transformGoogleDriveUrl(post.cover_image_url)}
                                                    alt={post.title}
                                                    fill
                                                    sizes="(max-width: 1024px) 100vw, 33vw"
                                                    className="object-cover opacity-60 transition-transform duration-500 group-hover:scale-105 group-hover:opacity-40"
                                                />
                                            ) : (
                                                <div className="absolute inset-0 bg-primary/5" />
                                            )}
                                            <div className="absolute inset-0 bg-linear-to-t from-black/80 to-transparent" />
                                            <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-8">
                                                <h3 className="text-xl sm:text-2xl font-black text-white line-clamp-2 uppercase tracking-tighter leading-[1.1] group-hover:text-primary transition-colors">
                                                    {post.title}
                                                </h3>
                                            </div>
                                        </Link>
                                    ))
                                ) : (
                                    <div className="flex-1 rounded-3xl bg-muted/10 border-2 border-dashed border-border/50" />
                                )}
                                <Link 
                                    href={`/${lang}/posts`}
                                    className="h-16 rounded-3xl border-2 border-primary/20 hover:bg-primary/5 flex items-center justify-center gap-3 transition-all"
                                >
                                    <span className="text-sm font-black uppercase tracking-widest text-primary">View More Featured</span>
                                    <ArrowRight className="h-4 w-4 text-primary" />
                                </Link>
                            </div>
                        </div>
                    )}
                </div>
            </section>

            {/* Categories Section */}
            <section className="py-20 sm:py-24 bg-muted/20">
                <div className="container mx-auto px-6 md:px-8">
                    <div className="flex flex-col sm:flex-row items-end justify-between mb-12 sm:mb-20 gap-6">
                        <div className="max-w-xl">
                            <Badge className="mb-4 bg-primary/10 text-primary border-primary/10 font-black uppercase tracking-widest text-[10px]">Explore</Badge>
                            <h2 className="text-2xl sm:text-4xl md:text-5xl font-black tracking-tighter uppercase leading-[0.9]">
                                What's on your <span className="gradient-text">Mind?</span>
                            </h2>
                        </div>
                        <Button variant="ghost" className="font-black uppercase tracking-widest text-primary">
                            Explore Categories <ChevronRight className="ml-2 h-4 w-4" />
                        </Button>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
                        {categories.map((category) => (
                            <Link
                                key={category.id}
                                href={`/${lang}/category/${category.slug}`}
                                className="group relative p-8 h-48 rounded-[2.5rem] bg-card border hover:border-primary/50 transition-all duration-300 overflow-hidden"
                            >
                                <div className="absolute top-0 right-0 p-4 opacity-5 bg-primary/10 -rotate-12 transition-transform group-hover:scale-150 flex items-center justify-center">
                                    <Globe className="h-16 w-16 sm:h-20 sm:w-20" />
                                </div>
                                <div className="relative z-10 flex flex-col h-full justify-between">
                                    <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center group-hover:bg-primary transition-colors">
                                        <BookOpen className="h-6 w-6 text-primary group-hover:text-primary-foreground" />
                                    </div>
                                    <div>
                                        <h3 className="text-base sm:text-xl font-black uppercase tracking-tight leading-tight">{category.name}</h3>
                                        <p className="text-[10px] sm:text-xs text-muted-foreground uppercase tracking-widest font-bold mt-1">Explore Stories</p>
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                </div>
            </section>

            {/* Latest Content */}
            <section className="py-20 sm:py-28">
                <div className="container mx-auto px-6 md:px-8">
                    <div className="mb-16 sm:mb-24 flex flex-col sm:flex-row items-end justify-between gap-6">
                        <div className="max-w-2xl">
                            <Badge className="mb-4 bg-primary/10 text-primary border-primary/10 font-black uppercase tracking-widest">Feed</Badge>
                            <h2 className="text-3xl sm:text-5xl md:text-6xl font-black tracking-tighter uppercase leading-none wrap-break-word">
                                Latest <span className="gradient-text">Updates.</span>
                            </h2>
                            <p className="text-muted-foreground mt-6 text-lg sm:text-xl font-medium max-w-lg">
                                Fresh stories, deep dives, and tutorials straight from the universe of tech.
                            </p>
                        </div>
                        <Button asChild size="lg" variant="outline" className="rounded-full px-8 py-6 font-black uppercase tracking-widest border-2">
                            <Link href={`/${lang}/posts`}>
                                View Archive
                            </Link>
                        </Button>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 sm:gap-12">
                        {recentPosts.length > 0 ? (
                            recentPosts.map((post) => (
                                <PostCard key={post.id} post={post} lang={lang} />
                            ))
                        ) : (
                            <div className="col-span-full py-20 text-center">
                                <Sparkles className="h-12 w-12 text-primary/30 mx-auto mb-4" />
                                <p className="text-muted-foreground text-xl font-medium">New stories are landing soon. Stay tuned!</p>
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
