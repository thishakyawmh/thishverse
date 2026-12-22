"use client"

import Link from "next/link"
import Image from "next/image"
import { useState, useEffect, useCallback, useRef } from "react"
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react"
import { cn, transformGoogleDriveUrl } from "@/lib/utils"
import type { Post } from "@/lib/types"

interface FeaturedCarouselProps {
    posts: Post[]
    lang: string
}

/**
 * Returns the shortest signed circular offset from `selectedIndex` to `index`
 * so flanking cards wrap symmetrically around the active center card.
 */
function getCircularOffset(index: number, selectedIndex: number, total: number): number {
    let offset = index - selectedIndex
    if (total > 2) {
        if (offset > total / 2) offset -= total
        if (offset < -total / 2) offset += total
    }
    return offset
}

/** Maps a circular deck offset to its layered 3D position, scale, and visibility classes. */
function getDeckLayerClasses(offset: number): string {
    switch (offset) {
        case 0:
            return "z-30 translate-x-0 scale-100 opacity-100"
        case -1:
            return "z-20 -translate-x-[11%] sm:-translate-x-[16%] scale-[0.88] sm:scale-[0.86] opacity-95 cursor-pointer"
        case 1:
            return "z-20 translate-x-[11%] sm:translate-x-[16%] scale-[0.88] sm:scale-[0.86] opacity-95 cursor-pointer"
        case -2:
            return "z-10 -translate-x-[20%] sm:-translate-x-[30%] scale-[0.76] sm:scale-[0.73] opacity-0 sm:opacity-85 pointer-events-none sm:pointer-events-auto cursor-pointer"
        case 2:
            return "z-10 translate-x-[20%] sm:translate-x-[30%] scale-[0.76] sm:scale-[0.73] opacity-0 sm:opacity-85 pointer-events-none sm:pointer-events-auto cursor-pointer"
        default:
            return "z-0 translate-x-0 scale-75 opacity-0 pointer-events-none"
    }
}

export function FeaturedCarousel({ posts, lang }: FeaturedCarouselProps) {
    const [selectedIndex, setSelectedIndex] = useState(0)
    const [isHovered, setIsHovered] = useState(false)
    const touchStartX = useRef<number | null>(null)

    const total = posts?.length || 0
    const safeIndex = total > 0 ? selectedIndex % total : 0

    const scrollPrev = useCallback(() => {
        if (total <= 1) return
        setSelectedIndex((prev) => (prev - 1 + total) % total)
    }, [total])

    const scrollNext = useCallback(() => {
        if (total <= 1) return
        setSelectedIndex((prev) => (prev + 1) % total)
    }, [total])

    const scrollTo = useCallback(
        (index: number) => {
            if (total <= 1) return
            setSelectedIndex(((index % total) + total) % total)
        },
        [total]
    )

    // Autoplay logic (pauses on hover)
    useEffect(() => {
        if (total <= 1 || isHovered) return

        const interval = setInterval(() => {
            setSelectedIndex((prev) => (prev + 1) % total)
        }, 5500)

        return () => clearInterval(interval)
    }, [total, isHovered])

    if (!posts || total === 0) {
        return (
            <div className="relative aspect-video max-w-[780px] mx-auto bg-muted/20 rounded-2xl flex items-center justify-center border border-dashed border-border">
                <p className="text-muted-foreground font-semibold text-sm">No featured content yet</p>
            </div>
        )
    }

    const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
        touchStartX.current = e.changedTouches[0]?.clientX ?? null
    }

    const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
        if (touchStartX.current === null || total <= 1) return
        const endX = e.changedTouches[0]?.clientX ?? touchStartX.current
        const deltaX = endX - touchStartX.current
        touchStartX.current = null

        if (Math.abs(deltaX) < 40) return
        if (deltaX < 0) {
            scrollNext()
        } else {
            scrollPrev()
        }
    }

    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
        if (e.key === "ArrowLeft") {
            e.preventDefault()
            scrollPrev()
        } else if (e.key === "ArrowRight") {
            e.preventDefault()
            scrollNext()
        }
    }

    return (
        <div
            className="relative w-full select-none focus:outline-none"
            tabIndex={total > 1 ? 0 : undefined}
            aria-roledescription="carousel"
            aria-label="Featured stories"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            onKeyDown={handleKeyDown}
        >
            {/* Layered Coverflow Deck Stage */}
            <div className="relative w-full py-4 sm:py-6 overflow-x-clip overflow-y-visible">
                <div
                    className={cn(
                        "relative mx-auto aspect-video",
                        total === 1 ? "w-full max-w-[780px]" : "w-[82%] sm:w-[74%] max-w-[780px]"
                    )}
                >
                    {posts.map((post, index) => {
                        const offset = getCircularOffset(index, safeIndex, total)
                        const isActive = offset === 0
                        const postHref = `/${lang}/posts/${encodeURIComponent(post.slug)}`

                        return (
                            <div
                                key={post.id}
                                onClick={!isActive ? () => scrollTo(index) : undefined}
                                className={cn(
                                    "absolute inset-0 rounded-2xl overflow-hidden transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] origin-center",
                                    isActive
                                        ? "shadow-[0_18px_40px_-14px_rgba(0,0,0,0.28)] dark:shadow-[0_22px_50px_-12px_rgba(0,0,0,0.65)] ring-1 ring-black/10 dark:ring-white/15"
                                        : "shadow-[0_10px_25px_-10px_rgba(0,0,0,0.2)] dark:shadow-lg ring-1 ring-black/10 dark:ring-white/10 hover:brightness-105",
                                    getDeckLayerClasses(offset)
                                )}
                                aria-hidden={!isActive}
                            >
                                {isActive ? (
                                    <Link
                                        href={postHref}
                                        className="group/active relative block h-full w-full"
                                    >
                                        <CoverMedia post={post} isActive />
                                        <span className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 z-10 inline-flex items-center gap-1.5 rounded-full bg-background/90 dark:bg-black/75 backdrop-blur-md border border-border/70 dark:border-white/15 px-3.5 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-semibold text-foreground shadow-lg group-hover/active:bg-primary group-hover/active:text-primary-foreground group-hover/active:border-primary transition-all duration-200">
                                            Read Story
                                            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover/active:translate-x-1" />
                                        </span>
                                    </Link>
                                ) : (
                                    <div className="relative h-full w-full">
                                        <CoverMedia post={post} isActive={false} />
                                        {/* Subtle recession veil so the front card clearly pops */}
                                        <div className="absolute inset-0 bg-black/30 dark:bg-black/50 transition-opacity duration-500" />
                                    </div>
                                )}
                            </div>
                        )
                    })}

                    {/* Previous / Next Navigation Arrows */}
                    {total > 1 && (
                        <>
                            <button
                                type="button"
                                onClick={scrollPrev}
                                aria-label="Previous featured story"
                                className="absolute -left-4 sm:-left-5 top-1/2 -translate-y-1/2 z-40 h-9 w-9 sm:h-11 sm:w-11 rounded-full bg-background/90 backdrop-blur-md border border-border/80 shadow-lg flex items-center justify-center text-foreground hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all duration-200 cursor-pointer"
                            >
                                <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
                            </button>
                            <button
                                type="button"
                                onClick={scrollNext}
                                aria-label="Next featured story"
                                className="absolute -right-4 sm:-right-5 top-1/2 -translate-y-1/2 z-40 h-9 w-9 sm:h-11 sm:w-11 rounded-full bg-background/90 backdrop-blur-md border border-border/80 shadow-lg flex items-center justify-center text-foreground hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all duration-200 cursor-pointer"
                            >
                                <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5" />
                            </button>
                        </>
                    )}
                </div>
            </div>

            {/* Dots Indicator */}
            {total > 1 && (
                <div className="flex justify-center gap-2 mt-5 sm:mt-6">
                    {posts.map((post, index) => (
                        <button
                            key={post.id}
                            type="button"
                            className={cn(
                                "h-2 rounded-full transition-all duration-350 cursor-pointer",
                                index === safeIndex
                                    ? "bg-primary w-6"
                                    : "bg-muted-foreground/30 hover:bg-muted-foreground/50 w-2"
                            )}
                            onClick={() => scrollTo(index)}
                            aria-label={`Go to slide ${index + 1}`}
                            aria-current={index === safeIndex ? "true" : undefined}
                        />
                    ))}
                </div>
            )}
        </div>
    )
}

function CoverMedia({ post, isActive }: { post: Post; isActive: boolean }) {
    if (post.cover_image_url) {
        return (
            <Image
                src={transformGoogleDriveUrl(post.cover_image_url)}
                alt={post.title}
                fill
                sizes="(max-width: 768px) 85vw, 780px"
                className={cn(
                    "object-cover transition-transform duration-700",
                    isActive && "group-hover/active:scale-[1.02]"
                )}
                priority={isActive}
            />
        )
    }

    return (
        <div className="absolute inset-0 bg-linear-to-br from-primary/20 via-card to-purple-500/20 flex flex-col items-center justify-center p-6 text-center">
            {post.categories?.[0] && (
                <span className="category-badge mb-3">
                    {post.categories[0].name}
                </span>
            )}
            <h3 className="text-lg sm:text-2xl font-bold text-foreground line-clamp-2 max-w-lg">
                {post.title}
            </h3>
        </div>
    )
}
