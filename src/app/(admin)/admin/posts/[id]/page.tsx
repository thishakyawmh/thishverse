"use client"

import { useState, useEffect, use } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import dynamic from "next/dynamic"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { GalleryEditor } from "@/components/image-carousel"
import { createClient } from "@/lib/supabase/client"
import { useAuth } from "@/components/auth-provider"
import { toast } from "sonner"
import { ArrowLeft, Save, Loader2, Trash2, ExternalLink, Images, ShieldAlert } from "lucide-react"
import type { Category, Tag } from "@/lib/types"
import { sanitizeSlug, slugify, transformGoogleDriveUrl } from "@/lib/utils"

// Dynamic import for RichTextEditor to avoid SSR issues
const RichTextEditor = dynamic(
    () => import("@/components/rich-text-editor").then((mod) => mod.RichTextEditor),
    { ssr: false, loading: () => <div className="border rounded-lg p-4 min-h-[400px] bg-muted/30 animate-pulse" /> }
)

interface EditPostPageProps {
    params: Promise<{ id: string }>
}

export default function EditPostPage({ params }: EditPostPageProps) {
    const { id } = use(params)
    const router = useRouter()
    const supabase = createClient()
    const { profile } = useAuth()

    const [isLoading, setIsLoading] = useState(true)
    const [isSaving, setIsSaving] = useState(false)
    const [isUnauthorized, setIsUnauthorized] = useState(false)
    const [categories, setCategories] = useState<Category[]>([])
    const [tagInput, setTagInput] = useState("")

    const [formData, setFormData] = useState({
        title: "",
        slug: "",
        excerpt: "",
        content: "",
        cover_image_url: "",
        gallery_enabled: false,
        gallery_images: [] as string[],
        status: "draft" as "draft" | "published",
        featured: false,
        language: "en",
        selectedCategories: [] as string[],
        selectedTags: [] as string[],
        published_at: null as string | null,
    })

    useEffect(() => {
        const fetchData = async () => {
            setIsLoading(true)

            const [postRes, categoriesRes, tagsRes] = await Promise.all([
                supabase
                    .from("posts")
                    .select(`
            *,
            post_categories(category_id),
            post_tags(tag_id)
          `)
                    .eq("id", id)
                    .single(),
                supabase.from("categories").select("*").order("name"),
                supabase.from("tags").select("*").order("name"),
            ])

            if (postRes.data) {
                const post = postRes.data

                // RBAC Check: Content Manager can only edit their own posts
                if (profile && profile.role === "content_manager" && post.author_id !== profile.id) {
                    setIsUnauthorized(true)
                    toast.error("You don't have permission to edit this post")
                    setTimeout(() => router.push("/admin/posts"), 2000)
                    return
                }

                // Map database tag IDs to tag names
                const resolvedTags = post.post_tags?.map((pt: { tag_id: string }) => {
                    const matchedTag = tagsRes.data?.find((t: Tag) => t.id === pt.tag_id)
                    return matchedTag ? matchedTag.name : null
                }).filter((name: string | null): name is string => name !== null) || []

                setFormData({
                    title: post.title,
                    slug: post.slug,
                    excerpt: post.excerpt || "",
                    content: post.content,
                    cover_image_url: post.cover_image_url || "",
                    gallery_enabled: post.gallery_enabled || false,
                    gallery_images: post.gallery_images || [],
                    status: post.status,
                    featured: post.featured,
                    language: post.language,
                    selectedCategories: post.post_categories?.map((pc: { category_id: string }) => pc.category_id) || [],
                    selectedTags: resolvedTags,
                    published_at: post.published_at,
                })
            }

            setCategories(categoriesRes.data || [])
            setIsLoading(false)
        }

        fetchData()
    }, [id, supabase, profile, router])

    const toggleCategory = (categoryId: string) => {
        setFormData((prev) => ({
            ...prev,
            selectedCategories: prev.selectedCategories.includes(categoryId)
                ? prev.selectedCategories.filter((cid) => cid !== categoryId)
                : [...prev.selectedCategories, categoryId],
        }))
    }

    const handleAddTag = (overrideValue?: string) => {
        const raw = typeof overrideValue === "string" ? overrideValue : tagInput
        if (!raw) return

        const tagsToAdd = raw
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean)

        if (tagsToAdd.length === 0) return

        setFormData((prev) => {
            const existingLower = new Set(prev.selectedTags.map((t) => t.toLowerCase()))
            const uniqueNewTags = tagsToAdd.filter((t) => !existingLower.has(t.toLowerCase()))
            return {
                ...prev,
                selectedTags: [...prev.selectedTags, ...uniqueNewTags],
            }
        })
        setTagInput("")
    }

    const handleRemoveTag = (indexToRemove: number) => {
        setFormData(prev => ({
            ...prev,
            selectedTags: prev.selectedTags.filter((_, idx) => idx !== indexToRemove)
        }))
    }

    const handleSubmit = async (publish: boolean = false) => {
        if (!formData.title.trim()) {
            toast.error("Title is required")
            return
        }

        if (!formData.content.trim()) {
            toast.error("Content is required")
            return
        }

        setIsSaving(true)

        try {
            console.log("🚀 Starting post update...", { id, publish })
            const status = publish ? "published" : formData.status
            const published_at = publish && !formData.published_at
                ? new Date().toISOString()
                : formData.published_at

            const finalSlug = sanitizeSlug(formData.slug, formData.title) || formData.slug

            const updateData: Record<string, unknown> = {
                title: formData.title,
                slug: finalSlug,
                excerpt: formData.excerpt,
                content: formData.content,
                cover_image_url: transformGoogleDriveUrl(formData.cover_image_url) || null,
                status,
                featured: formData.featured,
                language: formData.language,
                published_at,
            }

            if (formData.gallery_enabled) {
                updateData.gallery_enabled = formData.gallery_enabled
                updateData.gallery_images = formData.gallery_images
            }

            console.log("📝 Updating post record...", updateData)
            const { error: postError } = await supabase
                .from("posts")
                .update(updateData)
                .eq("id", id)

            if (postError) {
                console.error("❌ Post update failed:", postError)
                throw postError
            }
            console.log("✅ Post updated successfully")

            console.log("🧹 Updating categories...")
            await supabase.from("post_categories").delete().eq("post_id", id)
            if (formData.selectedCategories.length > 0) {
                const categoryInserts = formData.selectedCategories.map((categoryId) => ({
                    post_id: id,
                    category_id: categoryId,
                }))
                const { error: catError } = await supabase.from("post_categories").insert(categoryInserts)
                if (catError) console.error("⚠️ Category update failed:", catError)
            }

            console.log("🧹 Updating tags...")
            await supabase.from("post_tags").delete().eq("post_id", id)
            if (formData.selectedTags.length > 0) {
                console.log("🏷️ Resolving tag IDs for names:", formData.selectedTags)

                // 1. Fetch existing tags matching selected tag names
                const { data: existingTags, error: fetchError } = await supabase
                    .from("tags")
                    .select("id, name")
                    .in("name", formData.selectedTags)

                if (fetchError) {
                    console.error("⚠️ Fetching existing tags failed:", fetchError)
                    throw fetchError
                }

                const existingTagNames = existingTags?.map(t => t.name.toLowerCase()) || []
                const existingTagMap = new Map(existingTags?.map(t => [t.name.toLowerCase(), t.id]) || [])

                // 2. Identify which tags are new
                const newTagNames = formData.selectedTags.filter(
                    name => !existingTagNames.includes(name.toLowerCase())
                )

                const resolvedTagIds: string[] = [...existingTagMap.values()]

                // 3. Create missing tags
                if (newTagNames.length > 0) {
                    const newTagsPayload = newTagNames.map(name => ({
                        name,
                        slug: slugify(name)
                    }))

                    const { data: createdTags, error: createError } = await supabase
                        .from("tags")
                        .insert(newTagsPayload)
                        .select("id")

                    if (createError) {
                        console.error("⚠️ Dynamic tag creation failed:", createError)
                        throw createError
                    }
                    if (createdTags) {
                        resolvedTagIds.push(...createdTags.map(t => t.id))
                    }
                }

                // 4. Link the resolved tag IDs with this post in post_tags
                if (resolvedTagIds.length > 0) {
                    const tagInserts = resolvedTagIds.map((tagId) => ({
                        post_id: id,
                        tag_id: tagId,
                    }))
                    const { error: linkError } = await supabase.from("post_tags").insert(tagInserts)
                    if (linkError) {
                        console.error("⚠️ Tag link updates failed:", linkError)
                        throw linkError
                    }
                }
            }

            console.log("✨ Update complete! Refreshing...")
            toast.success(publish ? "Post published!" : "Post updated")
            router.refresh()
        } catch (error: unknown) {
            console.error("⛔ CRITICAL ERROR during post update:", error)
            const message = error instanceof Error ? error.message : "Failed to update post"
            toast.error(message)
        } finally {
            console.log("🏁 Save process finished.")
            setIsSaving(false)
        }
    }

    const handleUnpublish = async () => {
        setIsSaving(true)
        try {
            await supabase
                .from("posts")
                .update({ status: "draft" })
                .eq("id", id)

            setFormData((prev) => ({ ...prev, status: "draft" }))
            toast.success("Post unpublished")
        } catch {
            toast.error("Failed to unpublish")
        } finally {
            setIsSaving(false)
        }
    }

    const handleDelete = async () => {
        setIsSaving(true)
        try {
            await supabase.from("posts").delete().eq("id", id)
            toast.success("Post deleted")
            router.push("/admin/posts")
        } catch {
            toast.error("Failed to delete post")
        } finally {
            setIsSaving(false)
        }
    }

    if (isUnauthorized) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-6 bg-card/50 rounded-3xl border border-dashed border-destructive/30">
                <div className="h-16 w-16 rounded-full bg-destructive/10 flex items-center justify-center mb-4">
                    <ShieldAlert className="h-8 w-8 text-destructive" />
                </div>
                <h2 className="text-xl font-bold mb-2">Unauthorized Access</h2>
                <p className="text-muted-foreground mb-6">You are not the author of this post and do not have permission to edit it.</p>
                <Button asChild variant="outline">
                    <Link href="/admin/posts">Back to Posts</Link>
                </Button>
            </div>
        )
    }

    if (isLoading) {
        return (
            <div className="space-y-6">
                <div className="flex items-center gap-4">
                    <Skeleton className="h-10 w-10" />
                    <Skeleton className="h-8 w-48" />
                </div>
                <div className="grid gap-6 lg:grid-cols-3">
                    <div className="lg:col-span-2 space-y-6">
                        <Skeleton className="h-64" />
                        <Skeleton className="h-96" />
                    </div>
                    <div className="space-y-6">
                        <Skeleton className="h-48" />
                        <Skeleton className="h-32" />
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between flex-wrap gap-4">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="icon" asChild>
                        <Link href="/admin/posts">
                            <ArrowLeft className="h-4 w-4" />
                        </Link>
                    </Button>
                    <div>
                        <h1 className="text-2xl font-bold">Edit Post</h1>
                        <p className="text-muted-foreground flex items-center gap-2">
                            {formData.status === "published" ? (
                                <>
                                    <Badge>Published</Badge>
                                    <Link href={`/${formData.language}/posts/${formData.slug}`} target="_blank" className="text-primary hover:underline flex items-center gap-1">
                                        View <ExternalLink className="h-3 w-3" />
                                    </Link>
                                </>
                            ) : (
                                <Badge variant="secondary">Draft</Badge>
                            )}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    {formData.status === "published" && (
                        <Button variant="outline" onClick={handleUnpublish} disabled={isSaving}>
                            Unpublish
                        </Button>
                    )}
                    <Button
                        variant="outline"
                        onClick={() => handleSubmit(false)}
                        disabled={isSaving}
                    >
                        {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
                        Save
                    </Button>
                    {formData.status === "draft" && (
                        <Button onClick={() => handleSubmit(true)} disabled={isSaving}>
                            Publish
                        </Button>
                    )}
                </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
                {/* Main Content */}
                <div className="lg:col-span-2 space-y-6">
                    <Card>
                        <CardContent className="p-6 space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="title">Title</Label>
                                <Input
                                    id="title"
                                    value={formData.title}
                                    onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
                                    className="text-lg"
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="slug">Slug</Label>
                                <Input
                                    id="slug"
                                    value={formData.slug}
                                    onChange={(e) => setFormData((prev) => ({ ...prev, slug: e.target.value }))}
                                    onBlur={() => {
                                        if (formData.slug.trim()) {
                                            setFormData((prev) => ({
                                                ...prev,
                                                slug: sanitizeSlug(prev.slug, prev.title),
                                            }))
                                        }
                                    }}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="excerpt">Excerpt</Label>
                                <Textarea
                                    id="excerpt"
                                    value={formData.excerpt}
                                    onChange={(e) => setFormData((prev) => ({ ...prev, excerpt: e.target.value }))}
                                    rows={3}
                                />
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Content</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <RichTextEditor
                                content={formData.content}
                                onChange={(content) => setFormData((prev) => ({ ...prev, content }))}
                            />
                        </CardContent>
                    </Card>

                    {/* Gallery Section */}
                    <Card>
                        <CardHeader>
                            <div className="flex items-center justify-between">
                                <CardTitle className="flex items-center gap-2">
                                    <Images className="h-5 w-5" />
                                    Image Gallery
                                </CardTitle>
                                <Switch
                                    checked={formData.gallery_enabled}
                                    onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, gallery_enabled: checked }))}
                                />
                            </div>
                        </CardHeader>
                        {formData.gallery_enabled && (
                            <CardContent>
                                <GalleryEditor
                                    images={formData.gallery_images}
                                    onChange={(images) => setFormData((prev) => ({ ...prev, gallery_images: images }))}
                                    maxImages={5}
                                />
                            </CardContent>
                        )}
                    </Card>
                </div>

                {/* Sidebar */}
                <div className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Cover Image</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="cover_image">Image URL</Label>
                                <Input
                                    id="cover_image"
                                    placeholder="https://..."
                                    value={formData.cover_image_url}
                                    onChange={(e) => setFormData((prev) => ({ ...prev, cover_image_url: e.target.value }))}
                                />
                            </div>
                            {formData.cover_image_url && (
                                <div className="relative aspect-video bg-muted rounded-lg overflow-hidden">
                                    <Image
                                        src={transformGoogleDriveUrl(formData.cover_image_url)}
                                        alt="Cover preview"
                                        fill
                                        sizes="(max-width: 400px) 100vw, 400px"
                                        className="object-cover"
                                    />
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Settings</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-center justify-between">
                                <Label htmlFor="featured">Featured</Label>
                                <Switch
                                    id="featured"
                                    checked={formData.featured}
                                    onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, featured: checked }))}
                                />
                            </div>

                            <Separator />

                            <div className="space-y-2">
                                <Label>Language</Label>
                                <Select
                                    value={formData.language}
                                    onValueChange={(value) => setFormData((prev) => ({ ...prev, language: value }))}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="en">🌍 English — Global</SelectItem>
                                        <SelectItem value="si">🇱🇰 Sri Lankan Edition</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Categories</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="flex flex-wrap gap-2">
                                {categories.map((category) => (
                                    <Badge
                                        key={category.id}
                                        variant={formData.selectedCategories.includes(category.id) ? "default" : "outline"}
                                        className="cursor-pointer"
                                        onClick={() => toggleCategory(category.id)}
                                    >
                                        {category.name}
                                    </Badge>
                                ))}
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Tags</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex gap-2">
                                <Input
                                    placeholder="Add tags separated by commas, or press Enter..."
                                    value={tagInput}
                                    onChange={(e) => {
                                        const val = e.target.value
                                        if (val.includes(",")) {
                                            handleAddTag(val)
                                        } else {
                                            setTagInput(val)
                                        }
                                    }}
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter" || e.key === ",") {
                                            e.preventDefault()
                                            handleAddTag()
                                        }
                                    }}
                                />
                                <Button type="button" variant="outline" onClick={() => handleAddTag()}>
                                    Add
                                </Button>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                                {formData.selectedTags.length === 0 ? (
                                    <span className="text-xs text-muted-foreground italic">No tags added yet.</span>
                                ) : (
                                    formData.selectedTags.map((tag, idx) => (
                                        <Badge
                                            key={idx}
                                            variant="secondary"
                                            className="flex items-center gap-1.5 py-1 px-2.5 rounded-full text-xs font-semibold"
                                        >
                                            {tag}
                                            <button
                                                type="button"
                                                onClick={() => handleRemoveTag(idx)}
                                                className="text-muted-foreground hover:text-destructive font-bold text-sm ml-1 leading-none"
                                            >
                                                &times;
                                            </button>
                                        </Badge>
                                    ))
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    {/* Danger Zone */}
                    <Card className="border-destructive/50">
                        <CardHeader>
                            <CardTitle className="text-destructive">Danger Zone</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <Button variant="destructive" className="w-full">
                                        <Trash2 className="h-4 w-4 mr-2" />
                                        Delete Post
                                    </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                        <AlertDialogDescription>
                                            This action cannot be undone. This will permanently delete the post
                                            and all associated data (likes, comments, views).
                                        </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                        <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                                            Delete
                                        </AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    )
}
