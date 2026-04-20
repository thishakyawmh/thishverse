"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { formatDate, truncate } from "@/lib/utils"
import { Plus, Edit, Eye, Trash2 } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { useEffect, useState, useCallback } from "react"
import { useRouter } from "next/navigation"

type Post = {
    id: string
    author_id: string
    title: string
    slug: string
    status: string
    featured: boolean
    created_at: string
    language: string
    author: { full_name: string } | null
    categories: string[]
}

import { useAuth } from "@/components/auth-provider"

export default function AdminPostsPage() {
    const [posts, setPosts] = useState<Post[]>([])
    const [loading, setLoading] = useState(true)
    const [deleting, setDeleting] = useState<string | null>(null)
    const router = useRouter()
    const supabase = createClient()
    const { profile } = useAuth()

    const fetchPosts = useCallback(async () => {
        if (!profile) return
        setLoading(true)
        
        let query = supabase
            .from("posts")
            .select(`*, author:profiles!posts_author_id_fkey(full_name), categories:post_categories(category:categories(name))`)
        
        // Filter by author if Content Manager
        if (profile.role === "content_manager") {
            query = query.eq("author_id", profile.id)
        }
            
        const { data } = await query.order("created_at", { ascending: false })

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        setPosts((data || []).map((post: any) => ({
            ...post,
            author: post.author,
            categories: post.categories?.map((pc: { category: { name: string } }) => pc.category.name) || [],
        })))
        setLoading(false)
    }, [supabase, profile])

    useEffect(() => { 
        if (profile) fetchPosts() 
    }, [fetchPosts, profile])

    const handleDelete = async (post: Post) => {
        if (!profile) return

        // Extra safety check in UI
        if (profile.role !== "admin" && post.author_id !== profile.id) {
            alert("Permission denied")
            return
        }

        if (!confirm(`Delete "${post.title}"? This cannot be undone.`)) return
        setDeleting(post.id)
        const { error } = await supabase.from("posts").delete().eq("id", post.id)
        if (error) {
            alert("Failed to delete: " + error.message)
        } else {
            setPosts(prev => prev.filter(p => p.id !== post.id))
        }
        setDeleting(null)
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold" style={{ fontFamily: 'var(--font-poppins)' }}>Posts</h1>
                    <p className="text-muted-foreground text-sm mt-0.5">{posts.length} total posts</p>
                </div>
                <Button asChild className="btn-gradient text-white border-0">
                    <Link href="/admin/posts/new">
                        <Plus className="h-4 w-4 mr-2" />
                        New Post
                    </Link>
                </Button>
            </div>

            <Card className="border-border/50 overflow-hidden">
                <CardContent className="p-0">
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow className="border-border/50">
                                    <TableHead>Title</TableHead>
                                    <TableHead className="hidden md:table-cell">Author</TableHead>
                                    <TableHead className="hidden sm:table-cell">Status</TableHead>
                                    <TableHead className="hidden sm:table-cell">Section</TableHead>
                                    <TableHead className="hidden lg:table-cell">Categories</TableHead>
                                    <TableHead className="hidden md:table-cell">Date</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {loading ? (
                                    Array.from({ length: 4 }).map((_, i) => (
                                        <TableRow key={i}>
                                            <TableCell colSpan={7}>
                                                <div className="h-5 bg-muted rounded animate-pulse" />
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : posts.length > 0 ? (
                                    posts.map((post) => (
                                        <TableRow key={post.id} className="border-border/40">
                                            <TableCell>
                                                <div>
                                                    <p className="font-medium whitespace-nowrap overflow-hidden text-ellipsis max-w-[150px] sm:max-w-[300px]">{post.title}</p>
                                                    <p className="text-xs text-muted-foreground md:hidden mt-0.5">
                                                        {post.author?.full_name}
                                                    </p>
                                                </div>
                                            </TableCell>
                                            <TableCell className="hidden md:table-cell text-muted-foreground">
                                                {post.author?.full_name || "Unknown"}
                                            </TableCell>
                                            <TableCell className="hidden sm:table-cell">
                                                <Badge variant={post.status === "published" ? "default" : "secondary"} className="text-xs">
                                                    {post.status}
                                                </Badge>
                                                {post.featured && (
                                                    <Badge variant="outline" className="ml-1 text-xs">Featured</Badge>
                                                )}
                                            </TableCell>
                                            <TableCell className="hidden sm:table-cell">
                                                <span className={`text-xs font-medium px-2 py-1 rounded-full ${post.language === "si" ? "bg-amber-500/10 text-amber-600" : "bg-primary/10 text-primary"}`}>
                                                    {post.language === "si" ? "🇱🇰 Sri Lankan" : "🌍 Global"}
                                                </span>
                                            </TableCell>
                                            <TableCell className="hidden lg:table-cell">
                                                <div className="flex flex-wrap gap-1">
                                                    {post.categories.slice(0, 2).map((cat: string) => (
                                                        <Badge key={cat} variant="outline" className="text-xs">{cat}</Badge>
                                                    ))}
                                                    {post.categories.length > 2 && (
                                                        <Badge variant="outline" className="text-xs">+{post.categories.length - 2}</Badge>
                                                    )}
                                                </div>
                                            </TableCell>
                                            <TableCell className="hidden md:table-cell text-muted-foreground text-sm">
                                                {formatDate(post.created_at)}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <div className="flex items-center justify-end gap-1">
                                                    {post.status === "published" && (
                                                        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg" asChild>
                                                            <Link href={`/${post.language}/posts/${post.slug}`} target="_blank">
                                                                <Eye className="h-3.5 w-3.5" />
                                                            </Link>
                                                        </Button>
                                                    )}
                                                    <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg" asChild>
                                                        <Link href={`/admin/posts/${post.id}`}>
                                                            <Edit className="h-3.5 w-3.5" />
                                                        </Link>
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-8 w-8 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                                                        onClick={() => handleDelete(post)}
                                                        disabled={deleting === post.id}
                                                    >
                                                        {deleting === post.id
                                                            ? <span className="h-3.5 w-3.5 border-2 border-current border-t-transparent rounded-full animate-spin inline-block" />
                                                            : <Trash2 className="h-3.5 w-3.5" />
                                                        }
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={7} className="text-center py-16 text-muted-foreground">
                                            <div className="space-y-2">
                                                <p className="text-base font-medium">No posts yet</p>
                                                <p className="text-sm">Create your first post to get started</p>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}
