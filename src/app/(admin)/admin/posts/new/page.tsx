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
import { slugify } from "@/lib/utils"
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
    const [tags, setTags] = useState<Tag[]>([])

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
            const [categoriesRes, tagsRes] = await Promise.all([
                supabase.from("categories").select("*").order("name"),
                supabase.from("tags").select("*").order("name"),
            ])
            setCategories(categoriesRes.data || [])
            setTags(tagsRes.data || [])
        }
        fetchData()
    }, [supabase])

    const handleTitleChange = (title: string) => {
        setFormData((prev) => ({
            ...prev,
            title,
            slug: prev.slug || slugify(title),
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

    const toggleTag = (tagId: string) => {
        setFormData((prev) => ({
            ...prev,
            selectedTags: prev.selectedTags.includes(tagId)
                ? prev.selectedTags.filter((id) => id !== tagId)
                : [...prev.selectedTags, tagId],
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

            const postData: Record<string, unknown> = {
                title: formData.title,
                slug: formData.slug || slugify(formData.title),
                excerpt: formData.excerpt,
                content: formData.content,
                cover_image_url: formData.cover_image_url || null,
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
                console.log("🏷️ Inserting tags...", formData.selectedTags)
                const tagInserts = formData.selectedTags.map((tagId) => ({
                    post_id: post.id,
                    tag_id: tagId,
                }))
                const { error: tagError } = await supabase.from("post_tags").insert(tagInserts)
                if (tagError) console.error("⚠️ Tag insertion failed:", tagError)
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
                                    onChange={(e) => setFormData((prev) => ({ ...prev, slug: e.target.value }))}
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
                                        src={formData.cover_image_url}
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
                        <CardContent>
                            <div className="flex flex-wrap gap-2">
                                {tags.map((tag) => (
                                    <Badge
                                        key={tag.id}
                                        variant={formData.selectedTags.includes(tag.id) ? "default" : "outline"}
                                        className="cursor-pointer"
                                        onClick={() => toggleTag(tag.id)}
                                    >
                                        {tag.name}
                                    </Badge>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    )
}
