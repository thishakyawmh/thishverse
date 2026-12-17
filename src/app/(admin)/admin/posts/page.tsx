"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { formatDate, truncate } from "@/lib/utils"
import { Plus, Edit, Eye, Trash2, Star, Search, X, RotateCcw } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { useEffect, useState, useCallback, useMemo } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/components/auth-provider"
import { toast } from "sonner"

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

function formatShortDate(date: string | Date): string {
    return new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    }).format(new Date(date))
}

export default function AdminPostsPage() {
    const [posts, setPosts] = useState<Post[]>([])
    const [loading, setLoading] = useState(true)
    const [deleting, setDeleting] = useState<string | null>(null)
    const [togglingFeatured, setTogglingFeatured] = useState<string | null>(null)
    const [selectedTab, setSelectedTab] = useState<"global" | "si">("global")

    // Filter states
    const [searchQuery, setSearchQuery] = useState("")
    const [selectedCategory, setSelectedCategory] = useState("all")
    const [selectedStatus, setSelectedStatus] = useState("all")
    const [selectedFeatured, setSelectedFeatured] = useState("all")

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
            
        const { data, error } = await query.order("created_at", { ascending: false })

        if (error) {
            toast.error("Failed to load posts: " + error.message)
        } else {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            setPosts((data || []).map((post: any) => ({
                ...post,
                author: post.author,
                categories: post.categories?.map((pc: { category: { name: string } }) => pc.category.name) || [],
            })))
        }
        setLoading(false)
    }, [supabase, profile])

    useEffect(() => { 
        if (profile) fetchPosts() 
    }, [fetchPosts, profile])

    const counts = useMemo(() => {
        const globalCount = posts.filter(p => p.language !== "si").length
        const siCount = posts.filter(p => p.language === "si").length
        return { global: globalCount, si: siCount, all: posts.length }
    }, [posts])

    // Posts in current section tab (before search/category filters)
    const sectionPosts = useMemo(() => {
        if (selectedTab === "si") {
            return posts.filter(p => p.language === "si")
        }
        return posts.filter(p => p.language !== "si")
    }, [posts, selectedTab])

    // Dynamic unique categories within the active section
    const availableCategories = useMemo(() => {
        const set = new Set<string>()
        sectionPosts.forEach(p => p.categories?.forEach(c => set.add(c)))
        return Array.from(set).sort()
    }, [sectionPosts])

    // Filtered posts applying all active filters
    const filteredPosts = useMemo(() => {
        return sectionPosts.filter(post => {
            // Search query filter (matches title or author name)
            if (searchQuery.trim()) {
                const query = searchQuery.toLowerCase()
                const matchTitle = post.title.toLowerCase().includes(query)
                const matchAuthor = post.author?.full_name?.toLowerCase().includes(query)
                if (!matchTitle && !matchAuthor) return false
            }
            // Category filter
            if (selectedCategory !== "all") {
                if (!post.categories.includes(selectedCategory)) return false
            }
            // Status filter
            if (selectedStatus !== "all") {
                if (post.status !== selectedStatus) return false
            }
            // Featured filter
            if (selectedFeatured === "featured" && !post.featured) return false
            if (selectedFeatured === "standard" && post.featured) return false

            return true
        })
    }, [sectionPosts, searchQuery, selectedCategory, selectedStatus, selectedFeatured])

    const isFiltered = searchQuery.trim() !== "" || selectedCategory !== "all" || selectedStatus !== "all" || selectedFeatured !== "all"

    const handleResetFilters = () => {
        setSearchQuery("")
        setSelectedCategory("all")
        setSelectedStatus("all")
        setSelectedFeatured("all")
    }

    const handleTabChange = (val: "global" | "si") => {
        setSelectedTab(val)
        setSelectedCategory("all")
    }

    const handleToggleFeatured = async (post: Post) => {
        if (!profile) return

        if (profile.role !== "admin" && profile.role !== "content_manager") {
            toast.error("Permission denied")
            return
        }

        const newFeatured = !post.featured
        setTogglingFeatured(post.id)

        // Optimistic UI update
        setPosts(prev =>
            prev.map(p => (p.id === post.id ? { ...p, featured: newFeatured } : p))
        )

        const { error } = await supabase
            .from("posts")
            .update({ featured: newFeatured })
            .eq("id", post.id)

        if (error) {
            // Rollback on failure
            setPosts(prev =>
                prev.map(p => (p.id === post.id ? { ...p, featured: post.featured } : p))
            )
            toast.error("Failed to update featured status: " + error.message)
        } else {
            toast.success(
                newFeatured
                    ? `Marked "${truncate(post.title, 32)}" as featured`
                    : `Removed "${truncate(post.title, 32)}" from featured`
            )
        }
        setTogglingFeatured(null)
    }

    const handleDelete = async (post: Post) => {
        if (!profile) return

        // Extra safety check in UI
        if (profile.role !== "admin" && post.author_id !== profile.id) {
            toast.error("Permission denied: You can only delete your own posts")
            return
        }

        if (!confirm(`Delete "${post.title}"? This cannot be undone.`)) return
        setDeleting(post.id)
        const { error } = await supabase.from("posts").delete().eq("id", post.id)
        if (error) {
            toast.error("Failed to delete: " + error.message)
        } else {
            setPosts(prev => prev.filter(p => p.id !== post.id))
            toast.success(`Deleted "${truncate(post.title, 32)}"`)
        }
        setDeleting(null)
    }

    return (
        <div className="space-y-5 w-full min-w-0 max-w-full">
            {/* Top Bar with Title and New Post CTA */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight" style={{ fontFamily: 'var(--font-google-sans), sans-serif' }}>
                        Posts
                    </h1>
                    <p className="text-muted-foreground text-sm mt-0.5">
                        {loading
                            ? "Loading posts..."
                            : `${selectedTab === "global" ? `${counts.global} Global` : `${counts.si} Sri Lankan`} posts · ${posts.length} total`}
                    </p>
                </div>
                <Button asChild className="btn-gradient text-white border-0 shrink-0 shadow-md">
                    <Link href={`/admin/posts/new?lang=${selectedTab === "global" ? "en" : "si"}`}>
                        <Plus className="h-4 w-4 mr-2" />
                        New Post
                    </Link>
                </Button>
            </div>

            {/* Language Edition Tabs */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <Tabs
                    value={selectedTab}
                    onValueChange={(val) => handleTabChange(val as "global" | "si")}
                    className="w-full sm:w-auto"
                >
                    <TabsList className="bg-muted/70 p-1 border border-border/50 h-auto grid grid-cols-2 sm:inline-flex">
                        <TabsTrigger
                            value="global"
                            className="gap-2 px-4 py-2 font-medium text-xs sm:text-sm data-[state=active]:shadow-sm"
                        >
                            <span>🌍 Global</span>
                            <Badge
                                variant={selectedTab === "global" ? "default" : "secondary"}
                                className="ml-1 text-[11px] px-1.5 py-0 h-4 min-w-5 justify-center"
                            >
                                {counts.global}
                            </Badge>
                        </TabsTrigger>
                        <TabsTrigger
                            value="si"
                            className="gap-2 px-4 py-2 font-medium text-xs sm:text-sm data-[state=active]:shadow-sm"
                        >
                            <span>🇱🇰 Sri Lankan</span>
                            <Badge
                                variant={selectedTab === "si" ? "default" : "secondary"}
                                className="ml-1 text-[11px] px-1.5 py-0 h-4 min-w-5 justify-center"
                            >
                                {counts.si}
                            </Badge>
                        </TabsTrigger>
                    </TabsList>
                </Tabs>
            </div>

            {/* Filtering & Search Toolbar */}
            <div className="flex flex-col gap-3 rounded-xl border border-border/50 bg-card/40 p-3 sm:p-4 shadow-xs backdrop-blur-sm">
                <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
                    {/* Search Input */}
                    <div className="relative flex-1 min-w-[200px]">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                        <Input
                            placeholder={`Search ${selectedTab === "global" ? "Global" : "Sri Lankan"} posts by title or author...`}
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-9 pr-9 h-9 bg-background/60 border-border/60 text-sm"
                        />
                        {searchQuery && (
                            <button
                                onClick={() => setSearchQuery("")}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                title="Clear search"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        )}
                    </div>

                    {/* Filter Dropdowns */}
                    <div className="flex flex-wrap items-center gap-2">
                        {/* Category Filter */}
                        <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                            <SelectTrigger className="h-9 w-[140px] sm:w-[155px] bg-background/60 text-xs sm:text-sm">
                                <SelectValue placeholder="All Categories" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Categories</SelectItem>
                                {availableCategories.map((cat) => (
                                    <SelectItem key={cat} value={cat}>
                                        {cat}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        {/* Status Filter */}
                        <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                            <SelectTrigger className="h-9 w-[110px] sm:w-[120px] bg-background/60 text-xs sm:text-sm">
                                <SelectValue placeholder="All Status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Status</SelectItem>
                                <SelectItem value="published">Published</SelectItem>
                                <SelectItem value="draft">Draft</SelectItem>
                            </SelectContent>
                        </Select>

                        {/* Featured Filter */}
                        <Select value={selectedFeatured} onValueChange={setSelectedFeatured}>
                            <SelectTrigger className="h-9 w-[115px] sm:w-[125px] bg-background/60 text-xs sm:text-sm">
                                <SelectValue placeholder="Featured" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Posts</SelectItem>
                                <SelectItem value="featured">⭐ Featured Only</SelectItem>
                                <SelectItem value="standard">Standard Only</SelectItem>
                            </SelectContent>
                        </Select>

                        {/* Reset Filters Button */}
                        {isFiltered && (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={handleResetFilters}
                                className="h-9 px-2.5 text-xs text-muted-foreground hover:text-foreground gap-1"
                                title="Reset all filters"
                            >
                                <RotateCcw className="h-3.5 w-3.5" />
                                Reset
                            </Button>
                        )}
                    </div>
                </div>

                {/* Filtered Post Count Indicator */}
                <div className="flex items-center justify-between text-xs text-muted-foreground pt-1.5 border-t border-border/30">
                    <div className="flex items-center gap-2">
                        <span>
                            Showing <strong className="text-foreground font-semibold">{filteredPosts.length}</strong> of {sectionPosts.length} {selectedTab === "global" ? "Global" : "Sri Lankan"} posts
                        </span>
                        {isFiltered && (
                            <Badge variant="secondary" className="text-[11px] px-1.5 py-0 font-medium text-primary bg-primary/10">
                                Filtered ({filteredPosts.length})
                            </Badge>
                        )}
                    </div>
                    {isFiltered && (
                        <button
                            onClick={handleResetFilters}
                            className="text-xs text-primary hover:underline font-medium"
                        >
                            Clear all filters
                        </button>
                    )}
                </div>
            </div>

            {/* Posts Table Card */}
            <Card className="border-border/50 overflow-hidden w-full shadow-sm">
                <CardContent className="p-0 w-full overflow-hidden">
                    <div className="w-full overflow-hidden">
                        <Table className="w-full table-fixed" containerClassName="overflow-hidden">
                            <TableHeader>
                                <TableRow className="border-border/50 bg-muted/20">
                                    <TableHead className="px-3 sm:px-4 w-[28%]">Title</TableHead>
                                    <TableHead className="hidden md:table-cell px-3 w-[15%]">Author</TableHead>
                                    <TableHead className="hidden sm:table-cell px-2 w-[11%] text-center">Status</TableHead>
                                    <TableHead className="text-center px-2 w-[10%]">Featured</TableHead>
                                    <TableHead className="hidden xl:table-cell px-3 w-[14%] text-center">Categories</TableHead>
                                    <TableHead className="hidden lg:table-cell px-3 w-[11%] text-center">Date</TableHead>
                                    <TableHead className="text-right px-3 w-[11%]">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {loading ? (
                                    Array.from({ length: 4 }).map((_, i) => (
                                        <TableRow key={i}>
                                            <TableCell colSpan={7} className="px-3 sm:px-4 py-4">
                                                <div className="h-5 bg-muted rounded animate-pulse" />
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : filteredPosts.length > 0 ? (
                                    filteredPosts.map((post) => (
                                        <TableRow key={post.id} className="border-border/40 hover:bg-muted/30 transition-colors">
                                            {/* Title Column */}
                                            <TableCell className="px-3 sm:px-4 py-3.5 whitespace-normal align-middle">
                                                <div className="min-w-0 pr-2">
                                                    <p className="font-medium text-foreground text-sm leading-snug break-words whitespace-normal" title={post.title}>
                                                        {post.title}
                                                    </p>
                                                    <div className="flex flex-wrap items-center gap-1.5 mt-1 md:hidden text-xs text-muted-foreground">
                                                        <span className="truncate max-w-[120px]">{post.author?.full_name || "Unknown"}</span>
                                                        <span className="sm:hidden">•</span>
                                                        <span className="sm:hidden capitalize">{post.status}</span>
                                                    </div>
                                                </div>
                                            </TableCell>

                                            {/* Author Column */}
                                            <TableCell className="hidden md:table-cell text-muted-foreground text-sm px-3 py-3.5 whitespace-nowrap">
                                                <span className="truncate block" title={post.author?.full_name || "Unknown"}>
                                                    {post.author?.full_name || "Unknown"}
                                                </span>
                                            </TableCell>

                                            {/* Status Column */}
                                            <TableCell className="hidden sm:table-cell text-center px-2 py-3.5 whitespace-nowrap">
                                                <Badge
                                                    variant={post.status === "published" ? "default" : "secondary"}
                                                    className="text-xs capitalize font-medium"
                                                >
                                                    {post.status}
                                                </Badge>
                                            </TableCell>

                                            {/* Featured Switch Toggle Column */}
                                            <TableCell className="text-center px-2 py-3.5 whitespace-nowrap">
                                                <div className="inline-flex items-center justify-center gap-1.5">
                                                    <Switch
                                                        checked={post.featured}
                                                        onCheckedChange={() => handleToggleFeatured(post)}
                                                        disabled={togglingFeatured === post.id}
                                                        aria-label={`Toggle featured for ${post.title}`}
                                                        size="sm"
                                                        className="data-[state=checked]:bg-amber-500"
                                                    />
                                                    {togglingFeatured === post.id ? (
                                                        <span className="h-3 w-3 border-2 border-primary border-t-transparent rounded-full animate-spin inline-block shrink-0" />
                                                    ) : post.featured ? (
                                                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400 hidden xl:inline shrink-0" />
                                                    ) : null}
                                                </div>
                                            </TableCell>

                                            {/* Categories Column */}
                                            <TableCell className="hidden xl:table-cell text-center px-3 py-3.5 whitespace-nowrap">
                                                <div className="inline-flex items-center justify-center flex-wrap gap-1">
                                                    {post.categories.slice(0, 1).map((cat: string) => (
                                                        <Badge key={cat} variant="outline" className="text-xs truncate max-w-[130px]" title={cat}>
                                                            {cat}
                                                        </Badge>
                                                    ))}
                                                    {post.categories.length > 1 && (
                                                        <Badge variant="outline" className="text-xs">
                                                            +{post.categories.length - 1}
                                                        </Badge>
                                                    )}
                                                </div>
                                            </TableCell>

                                            {/* Date Column */}
                                            <TableCell className="hidden lg:table-cell text-muted-foreground text-sm text-center px-3 py-3.5 whitespace-nowrap">
                                                {formatShortDate(post.created_at)}
                                            </TableCell>

                                            {/* Actions Column */}
                                            <TableCell className="text-right px-3 py-3.5 whitespace-nowrap">
                                                <div className="flex items-center justify-end gap-1">
                                                    {post.status === "published" && (
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground shrink-0"
                                                            asChild
                                                            title="View post on website"
                                                        >
                                                            <Link href={`/${post.language || "en"}/posts/${post.slug}`} target="_blank">
                                                                <Eye className="h-3.5 w-3.5" />
                                                            </Link>
                                                        </Button>
                                                    )}
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground shrink-0"
                                                        asChild
                                                        title="Edit post"
                                                    >
                                                        <Link href={`/admin/posts/${post.id}`}>
                                                            <Edit className="h-3.5 w-3.5" />
                                                        </Link>
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-8 w-8 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0"
                                                        onClick={() => handleDelete(post)}
                                                        disabled={deleting === post.id}
                                                        title="Delete post"
                                                    >
                                                        {deleting === post.id ? (
                                                            <span className="h-3.5 w-3.5 border-2 border-current border-t-transparent rounded-full animate-spin inline-block" />
                                                        ) : (
                                                            <Trash2 className="h-3.5 w-3.5" />
                                                        )}
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={7} className="text-center py-16 text-muted-foreground">
                                            {isFiltered ? (
                                                <div className="space-y-2.5">
                                                    <p className="text-base font-medium">No posts match your filters</p>
                                                    <p className="text-sm">Try adjusting your search query or dropdown filters</p>
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={handleResetFilters}
                                                        className="mt-3 gap-1.5"
                                                    >
                                                        <RotateCcw className="h-3.5 w-3.5" />
                                                        Clear Filters
                                                    </Button>
                                                </div>
                                            ) : (
                                                <div className="space-y-2">
                                                    <p className="text-base font-medium">
                                                        No {selectedTab === "global" ? "Global" : "Sri Lankan"} posts yet
                                                    </p>
                                                    <p className="text-sm">
                                                        Create your first {selectedTab === "global" ? "Global" : "Sri Lankan"} post to get started
                                                    </p>
                                                    <Button asChild size="sm" className="btn-gradient text-white border-0 mt-3 shadow-md">
                                                        <Link href={`/admin/posts/new?lang=${selectedTab === "global" ? "en" : "si"}`}>
                                                            <Plus className="h-4 w-4 mr-1.5" />
                                                            New {selectedTab === "global" ? "Global" : "Sri Lankan"} Post
                                                        </Link>
                                                    </Button>
                                                </div>
                                            )}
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
