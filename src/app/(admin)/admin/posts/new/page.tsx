"use client"

import { useState, useEffect } from "react"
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
import { Separator } from "@/components/ui/separator"
import { GalleryEditor } from "@/components/image-carousel"
import { createClient } from "@/lib/supabase/client"
import { useAuth } from "@/components/auth-provider"
import { sanitizeSlug, slugify, transformGoogleDriveUrl } from "@/lib/utils"
import { toast } from "sonner"
import { ArrowLeft, Save, Loader2, Images } from "lucide-react"
import type { Category, Tag } from "@/lib/types"

// Dynamic import for RichTextEditor to avoid SSR issues
const RichTextEditor = dynamic(
    () => import("@/components/rich-text-editor").then((mod) => mod.RichTextEditor),
    { ssr: false, loading: () => <div className="border rounded-lg p-4 min-h-[400px] bg-muted/30 animate-pulse" /> }
)

export default function NewPostPage() {
    const router = useRouter()
    const { user } = useAuth()
    const supabase = createClient()

    const [isLoading, setIsLoading] = useState(false)
    const [categories, setCategories] = useState<Category[]>([])
    const [tagInput, setTagInput] = useState("")
    const [isSlugManuallyEdited, setIsSlugManuallyEdited] = useState(false)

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
    })

    useEffect(() => {
        const fetchData = async () => {
            const categoriesRes = await supabase.from("categories").select("*").order("name")
            setCategories(categoriesRes.data || [])
        }
        fetchData()
    }, [supabase])

    const handleTitleChange = (title: string) => {
        setFormData((prev) => ({
            ...prev,
            title,
            slug: isSlugManuallyEdited ? prev.slug : sanitizeSlug(title),
        }))
    }

    const toggleCategory = (categoryId: string) => {
        setFormData((prev) => ({
            ...prev,
            selectedCategories: prev.selectedCategories.includes(categoryId)
                ? prev.selectedCategories.filter((id) => id !== categoryId)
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
        if (!user) {
            toast.error("You must be logged in")
            return
        }

        if (!formData.title.trim()) {
            toast.error("Title is required")
            return
        }

        if (!formData.content.trim()) {
            toast.error("Content is required")
            return
        }

        setIsLoading(true)

        try {
            console.log("🚀 Starting post creation...", { publish })
            const status = publish ? "published" : formData.status
            const published_at = publish ? new Date().toISOString() : null

            const finalSlug = sanitizeSlug(formData.slug, formData.title) || `post-${Date.now()}`

            const postData: Record<string, unknown> = {
                title: formData.title,
                slug: finalSlug,
                excerpt: formData.excerpt,
                content: formData.content,
                cover_image_url: transformGoogleDriveUrl(formData.cover_image_url) || null,
                author_id: user.id,
                status,
                featured: formData.featured,
                language: formData.language,
                published_at,
            }

            if (formData.gallery_enabled) {
                postData.gallery_enabled = formData.gallery_enabled
                postData.gallery_images = formData.gallery_images
            }

            console.log("📝 Inserting post record...", postData)
            const { data: post, error: postError } = await supabase
                .from("posts")
                .insert(postData)
                .select()
                .single()

            if (postError) {
                console.error("❌ Post record insertion failed:", postError)
                throw postError
            }
            console.log("✅ Post record created successfully:", post.id)

            if (formData.selectedCategories.length > 0) {
                console.log("📂 Inserting categories...", formData.selectedCategories)
                const categoryInserts = formData.selectedCategories.map((categoryId) => ({
                    post_id: post.id,
                    category_id: categoryId,
                }))
                const { error: catError } = await supabase.from("post_categories").insert(categoryInserts)
                if (catError) console.error("⚠️ Category insertion failed:", catError)
            }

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

                // 4. Link the resolved tag IDs with the new post in post_tags
                if (resolvedTagIds.length > 0) {
                    const tagInserts = resolvedTagIds.map((tagId) => ({
                        post_id: post.id,
                        tag_id: tagId,
                    }))
                    const { error: linkError } = await supabase.from("post_tags").insert(tagInserts)
                    if (linkError) {
                        console.error("⚠️ Tag link insertion failed:", linkError)
                        throw linkError
                    }
                }
            }

            console.log("✨ Post creation complete! Redirecting...")
            toast.success(publish ? "Post published!" : "Post saved as draft")
            router.push("/admin/posts")
        } catch (error: unknown) {
            console.error("⛔ CRITICAL ERROR during post creation:", error)
            const message = error instanceof Error ? error.message : "Failed to save post"
            toast.error(message)
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="icon" asChild>
                        <Link href="/admin/posts">
                            <ArrowLeft className="h-4 w-4" />
                        </Link>
                    </Button>
                    <div>
                        <h1 className="text-2xl font-bold">New Post</h1>
                        <p className="text-muted-foreground">Create a new blog post</p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <Button
                        variant="outline"
                        onClick={() => handleSubmit(false)}
                        disabled={isLoading}
                    >
                        {isLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
                        Save Draft
                    </Button>
                    <Button onClick={() => handleSubmit(true)} disabled={isLoading}>
                        {isLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                        Publish
                    </Button>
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
                                    placeholder="Enter post title..."
                                    value={formData.title}
                                    onChange={(e) => handleTitleChange(e.target.value)}
                                    className="text-lg"
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="slug">Slug</Label>
                                <Input
                                    id="slug"
                                    placeholder="post-url-slug"
                                    value={formData.slug}
                                    onChange={(e) => {
                                        const val = e.target.value
                                        setIsSlugManuallyEdited(val.trim().length > 0)
                                        setFormData((prev) => ({ ...prev, slug: val }))
                                    }}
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
                                    placeholder="Brief description of the post..."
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
                </div>
            </div>
        </div>
    )
}
