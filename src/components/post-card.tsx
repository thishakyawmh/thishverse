import Link from "next/link"
import Image from "next/image"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { CopyLinkButton } from "@/components/copy-link-button"
import { formatDate, transformGoogleDriveUrl } from "@/lib/utils"
import { Clock, Eye, Heart, ArrowUpRight } from "lucide-react"
import type { Post, Category } from "@/lib/types"

interface PostCardProps {
    post: Post & {
        categories?: Category[]
        view_count?: number
        like_count?: number
    }
    variant?: "default" | "horizontal" | "minimal"
    lang?: string
}

export function PostCard({ post, variant = "default", lang = "en" }: PostCardProps) {
    const author = post.author as { id: string; full_name: string | null; avatar_url: string | null } | null

    if (variant === "horizontal") {
        return (
            <Link
                href={`/${lang}/posts/${post.slug}`}
                className="group flex gap-5 items-center p-3 rounded-2xl hover:bg-muted/50 transition-all duration-300 border border-transparent hover:border-border"
            >
                <div className="relative w-24 h-24 rounded-xl overflow-hidden shrink-0 ring-1 ring-border/50 shadow-sm">
                    {post.cover_image_url ? (
                        <Image
                            src={transformGoogleDriveUrl(post.cover_image_url)}
                            alt={post.title}
                            fill
                            sizes="96px"
                            className="object-cover transition-transform duration-500 group-hover:scale-110"
                        />
                    ) : (
                        <div className="absolute inset-0 bg-linear-to-br from-primary/20 to-accent/20" />
                    )}
                </div>
                <div className="flex-1 min-w-0">
                    {post.categories?.[0] && (
                        <span className="text-[10px] font-bold uppercase tracking-wider text-primary mb-1 block">
                            {post.categories[0].name}
                        </span>
                    )}
                    <h3 className="font-bold text-base line-clamp-2 group-hover:text-primary transition-colors mb-2 leading-tight">
                        {post.title}
                    </h3>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatDate(post.published_at || post.created_at)}
                        </span>
                    </div>
                </div>
            </Link>
        )
    }

    if (variant === "minimal") {
        return (
            <Link
                href={`/${lang}/posts/${post.slug}`}
                className="group block p-5 rounded-2xl hover:bg-muted/50 transition-all duration-300 border border-transparent hover:border-border"
            >
                <div className="flex justify-between items-start gap-4 mb-3">
                    <h3 className="font-semibold text-lg line-clamp-2 group-hover:text-primary transition-colors leading-snug">
                        {post.title}
                    </h3>
                    <div className="p-2 rounded-full bg-primary/5 group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300">
                        <ArrowUpRight className="h-4 w-4" />
                    </div>
                </div>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="px-2 py-0.5 rounded-full bg-muted font-medium">
                        {formatDate(post.published_at || post.created_at)}
                    </span>
                    {post.view_count !== undefined && (
                        <span className="flex items-center gap-1">
                            <Eye className="h-3 w-3" />
                            {post.view_count} views
                        </span>
                    )}
                </div>
            </Link>
        )
    }

    return (
        <article className="group relative flex flex-col bg-card rounded-3xl border border-border/50 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-500 hover:-translate-y-1">
            <Link href={`/${lang}/posts/${post.slug}`} className="absolute inset-0 z-10">
                <span className="sr-only">View Post</span>
            </Link>

            {/* Image Section */}
            <div className="relative aspect-[16/10] overflow-hidden">
                {post.cover_image_url ? (
                    <Image
                        src={transformGoogleDriveUrl(post.cover_image_url)}
                        alt={post.title}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover transition-transform duration-700 group-hover:scale-110"
                        priority={post.featured}
                    />
                ) : (
                    <div className="absolute inset-0 bg-linear-to-br from-primary/10 via-primary/5 to-accent/10 flex items-center justify-center">
                        <span className="text-4xl font-black text-primary/5 uppercase tracking-tighter">ThishVerse</span>
                    </div>
                )}
                
                {/* Decorative Overlays */}
                <div className="absolute inset-0 bg-linear-to-t from-black/60 via-black/10 to-transparent opacity-60 group-hover:opacity-40 transition-opacity duration-500" />
                <div className="absolute inset-0 ring-1 ring-inset ring-white/10" />

                {/* Status Badges */}
                <div className="absolute top-4 left-4 z-20 flex gap-2">
                    {post.categories?.[0] && (
                        <Badge className="bg-white/10 hover:bg-white/20 text-white border-white/20 backdrop-blur-md shadow-lg font-bold text-[10px] uppercase tracking-wider px-2.5 py-1">
                            {post.categories[0].name}
                        </Badge>
                    )}
                    {post.featured && (
                        <Badge className="bg-primary text-primary-foreground border-0 shadow-lg font-bold text-[10px] uppercase tracking-wider px-2.5 py-1">
                            Featured
                        </Badge>
                    )}
                </div>

                {/* Bottom-right Reveal Icon */}
                <div className="absolute bottom-4 right-4 z-20 translate-y-8 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-500">
                    <div className="p-2.5 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-white shadow-xl">
                        <ArrowUpRight className="h-5 w-5" />
                    </div>
                </div>
            </div>

            {/* Content Section */}
            <div className="flex flex-col flex-1 p-6">
                {/* Meta Row */}
                <div className="flex items-center gap-4 mb-4 text-[11px] font-bold uppercase tracking-widest text-muted-foreground/70">
                    <span className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5" />
                        {formatDate(post.published_at || post.created_at)}
                    </span>
                    {post.view_count !== undefined && post.view_count > 0 && (
                        <span className="flex items-center gap-1.5">
                            <Eye className="h-3.5 w-3.5" />
                            {post.view_count}
                        </span>
                    )}
                    {post.like_count !== undefined && post.like_count > 0 && (
                        <span className="flex items-center gap-1.5 text-primary/80">
                            <Heart className="h-3.5 w-3.5 fill-current" />
                            {post.like_count}
                        </span>
                    )}
                </div>

                {/* Title & Excerpt */}
                <div className="mb-6 flex-1">
                    <h3 className="text-xl font-semibold leading-[1.2] mb-3 group-hover:text-primary transition-colors duration-300 tracking-tight line-clamp-2">
                        {post.title}
                    </h3>
                    <p className="text-muted-foreground/80 text-sm leading-relaxed line-clamp-2 italic">
                        {post.excerpt}
                    </p>
                </div>

                {/* Footer Section */}
                <div className="flex items-center justify-between pt-5 border-t border-border/40 mt-auto">
                    {author && (
                        <div className="flex items-center gap-3">
                            <div className="relative">
                                <Avatar className="h-9 w-9 ring-2 ring-primary/10 transition-transform duration-300 group-hover:scale-105">
                                    <AvatarImage src={author.avatar_url || ""} />
                                    <AvatarFallback className="bg-primary/5 text-primary text-xs font-bold leading-none">
                                        {author.full_name?.charAt(0) || "A"}
                                    </AvatarFallback>
                                </Avatar>
                            </div>
                            <div className="flex flex-col">
                                <span className="text-sm font-medium leading-none mb-1 group-hover:text-primary transition-colors">{author.full_name}</span>
                                <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium">Author</span>
                            </div>
                        </div>
                    )}
                    <div className="z-20">
                        <CopyLinkButton postId={post.id} variant="icon" />
                    </div>
                </div>
            </div>
        </article>
    )
}
