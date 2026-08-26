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
        <article className="group relative flex flex-col bg-card rounded-xl border border-border/80 overflow-hidden transition-all duration-200 hover:border-primary/20">
            <Link href={`/${lang}/posts/${post.slug}`} className="absolute inset-0 z-10">
                <span className="sr-only">View Post</span>
            </Link>

            {/* Image Section */}
            <div className="relative aspect-video overflow-hidden border-b border-border/50">
                {post.cover_image_url ? (
                    <Image
                        src={transformGoogleDriveUrl(post.cover_image_url)}
                        alt={post.title}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-102"
                        priority={post.featured}
                    />
                ) : (
                    <div className="absolute inset-0 bg-linear-to-br from-primary/10 via-primary/5 to-accent/10 flex items-center justify-center">
                        <span className="text-2xl font-bold text-primary/5 uppercase tracking-wider">ThishVerse</span>
                    </div>
                )}
                
                {/* Status Badges */}
                <div className="absolute top-3 left-3 z-20 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    {post.categories?.[0] && (
                        <Badge className="bg-primary/95 text-primary-foreground border-none font-semibold text-[9px] uppercase tracking-wider px-2 py-0.5 shadow-none rounded-md">
                            {post.categories[0].name}
                        </Badge>
                    )}
                    {post.featured && (
                        <Badge className="bg-amber-500 text-white border-none font-semibold text-[9px] uppercase tracking-wider px-2 py-0.5 shadow-none rounded-md">
                            Featured
                        </Badge>
                    )}
                </div>
            </div>

            {/* Content Section */}
            <div className="flex flex-col flex-1 p-5">
                {/* Meta Row */}
                <div className="flex items-center gap-3 mb-3 text-xs text-muted-foreground/80 font-medium">
                    <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {formatDate(post.published_at || post.created_at)}
                    </span>
                    {post.view_count !== undefined && post.view_count > 0 && (
                        <span className="flex items-center gap-1">
                            <Eye className="h-3.5 w-3.5" />
                            {post.view_count}
                        </span>
                    )}
                </div>

                {/* Title & Excerpt */}
                <div className="mb-4 flex-1">
                    <h3 className="text-base sm:text-lg font-bold leading-snug mb-2 group-hover:text-primary transition-colors duration-200 line-clamp-2">
                        {post.title}
                    </h3>
                    <p className="text-muted-foreground/85 text-xs sm:text-sm leading-relaxed line-clamp-2">
                        {post.excerpt}
                    </p>
                </div>

                {/* Footer Section */}
                <div className="flex items-center justify-between pt-4 border-t border-border/50 mt-auto">
                    {author && (
                        <div className="flex items-center gap-2">
                            <Avatar className="h-7 w-7">
                                <AvatarImage src={author.avatar_url || ""} />
                                <AvatarFallback className="bg-primary/5 text-primary text-xs font-semibold">
                                    {author.full_name?.charAt(0) || "A"}
                                </AvatarFallback>
                            </Avatar>
                            <span className="text-xs font-semibold text-foreground group-hover:text-primary transition-colors">{author.full_name}</span>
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
