"use client"

import Link from "next/link"
import Image from "next/image"
import { useState, useEffect, useCallback } from "react"
import useEmblaCarousel from "embla-carousel-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react"
import { cn, transformGoogleDriveUrl } from "@/lib/utils"
import type { Post } from "@/lib/types"

interface FeaturedCarouselProps {
    posts: Post[]
    lang: string
}

export function FeaturedCarousel({ posts, lang }: FeaturedCarouselProps) {
    const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true })
    const [selectedIndex, setSelectedIndex] = useState(0)
    const [isHovered, setIsHovered] = useState(false)

    const scrollPrev = useCallback(() => {
        if (emblaApi) emblaApi.scrollPrev()
    }, [emblaApi])

    const scrollNext = useCallback(() => {
        if (emblaApi) emblaApi.scrollNext()
    }, [emblaApi])

    const scrollTo = useCallback((index: number) => {
        if (emblaApi) emblaApi.scrollTo(index)
    }, [emblaApi])

    // Update selected index on scroll
    useEffect(() => {
        if (!emblaApi) return
        
        const onSelect = () => {
            setSelectedIndex(emblaApi.selectedScrollSnap())
        }
        
        emblaApi.on("select", onSelect)
        return () => {
            emblaApi.off("select", onSelect)
        }
    }, [emblaApi])

    // Autoplay logic (pauses on hover)
    useEffect(() => {
        if (!emblaApi || posts.length <= 1 || isHovered) return

        const interval = setInterval(() => {
            emblaApi.scrollNext()
        }, 5500) // 5.5 seconds slide timer

        return () => clearInterval(interval)
    }, [emblaApi, posts.length, isHovered])

    if (!posts || posts.length === 0) {
        return (
            <div className="relative aspect-video bg-muted/20 rounded-2xl flex items-center justify-center border border-dashed border-border">
                <p className="text-muted-foreground font-semibold text-sm">No featured content yet</p>
            </div>
        )
    }

    // Single post layout (no carousel functionality needed)
    if (posts.length === 1) {
        const post = posts[0]
        return renderPostCard(post, lang, false)
    }

    return (
        <div 
            className="relative group/carousel w-full"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            {/* Viewport */}
            <div className="overflow-hidden rounded-3xl" ref={emblaRef}>
                <div className="flex">
                    {posts.map((post) => (
                        <div key={post.id} className="relative flex-[0_0_100%] min-w-0">
                            {renderPostCard(post, lang, true)}
                        </div>
                    ))}
                </div>
            </div>

            {/* Navigation Arrows (Large screens) */}
            <Button
                variant="secondary"
                size="icon"
                className="absolute -left-4 lg:-left-6 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full opacity-0 group-hover/carousel:opacity-100 transition-all duration-300 shadow-md border border-border/60 hover:bg-muted hover:scale-105 z-20 hidden sm:flex"
                onClick={scrollPrev}
            >
                <ChevronLeft className="h-4.5 w-4.5" />
            </Button>
            <Button
                variant="secondary"
                size="icon"
                className="absolute -right-4 lg:-right-6 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full opacity-0 group-hover/carousel:opacity-100 transition-all duration-300 shadow-md border border-border/60 hover:bg-muted hover:scale-105 z-20 hidden sm:flex"
                onClick={scrollNext}
            >
                <ChevronRight className="h-4.5 w-4.5" />
            </Button>

            {/* Dots Indicator */}
            <div className="flex justify-center gap-2 mt-6">
                {posts.map((_, index) => (
                    <button
                        key={index}
                        className={cn(
                            "h-2.5 rounded-full transition-all duration-350",
                            index === selectedIndex
                                ? "bg-primary w-6"
                                : "bg-muted-foreground/30 hover:bg-muted-foreground/50 w-2.5"
                        )}
                        onClick={() => scrollTo(index)}
                        aria-label={`Go to slide ${index + 1}`}
                    />
                ))}
            </div>
        </div>
    )
}

// Reusable card renderer matching Option 2
function renderPostCard(post: Post, lang: string, hasCarousel: boolean) {
    return (
        <div className={cn(
            "relative overflow-hidden border border-border/50 bg-linear-to-br from-card via-card to-primary/5 shadow-xs hover:shadow-md transition-all duration-300 group/hero h-full",
            hasCarousel ? "rounded-3xl p-6 sm:p-8 lg:p-10 mx-1" : "rounded-3xl p-6 sm:p-8 lg:p-10"
        )}>
            {/* Ambient Glow behind image on hover */}
            <div className="absolute top-1/2 right-0 -translate-y-1/2 w-72 h-72 bg-primary/10 rounded-full blur-3xl opacity-0 group-hover/hero:opacity-100 transition-opacity duration-700 pointer-events-none" />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center relative z-10">
                {/* Left Side: Typography */}
                <div className="lg:col-span-6 flex flex-col items-start order-2 lg:order-1">
                    {/* Category & Badge */}
                    <div className="flex items-center gap-2 mb-4">
                        {post.categories?.[0] && (
                            <span className="category-badge">
                                {post.categories[0].name}
                            </span>
                        )}
                        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest bg-muted px-2 py-0.5 rounded-sm">
                            Spotlight
                        </span>
                    </div>
                    
                    {/* Title */}
                    <Link href={`/${lang}/posts/${post.slug}`}>
                        <h2 className="text-2xl sm:text-3xl lg:text-4xl xl:text-5xl font-black tracking-tight mb-4 text-foreground group-hover/hero:text-primary transition-colors duration-300 leading-tight">
                            {post.title}
                        </h2>
                    </Link>
                    
                    {/* Excerpt */}
                    <p className="text-muted-foreground/90 text-sm sm:text-base leading-relaxed mb-8 line-clamp-3 sm:line-clamp-4">
                        {post.excerpt}
                    </p>
                    
                    {/* Meta Row & CTA */}
                    <div className="flex flex-wrap items-center justify-between w-full gap-4 pt-6 border-t border-border/50">
                        {post.author && (
                            <div className="flex items-center gap-3">
                                <Avatar className="h-10 w-10 ring-2 ring-primary/20">
                                    <AvatarImage src={post.author.avatar_url || ""} />
                                    <AvatarFallback>{post.author.full_name?.charAt(0) || "A"}</AvatarFallback>
                                </Avatar>
                                <div className="flex flex-col">
                                    <span className="text-sm font-semibold text-foreground">
                                        {post.author.full_name}
                                    </span>
                                    <span className="text-xs text-muted-foreground">
                                        {new Date(post.published_at || post.created_at).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                                    </span>
                                </div>
                            </div>
                        )}
                        
                        <Button asChild className="btn-gradient shadow-xs hover:shadow-md hover:scale-102 transition-all duration-200 px-5 py-2.5 rounded-full text-xs font-semibold">
                            <Link href={`/${lang}/posts/${post.slug}`} className="inline-flex items-center gap-2 group/btn">
                                Read Full Story 
                                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover/btn:translate-x-1" />
                            </Link>
                        </Button>
                    </div>
                </div>

                {/* Right Side: Cover Image */}
                <div className="lg:col-span-6 order-1 lg:order-2">
                    <Link href={`/${lang}/posts/${post.slug}`} className="block relative aspect-video w-full overflow-hidden rounded-2xl border border-border/80 shadow-md group-hover/hero:shadow-xl group-hover/hero:border-primary/20 transition-all duration-500 bg-muted/20">
                        {post.cover_image_url ? (
                            <Image
                                src={transformGoogleDriveUrl(post.cover_image_url)}
                                alt={post.title}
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
    )
}
