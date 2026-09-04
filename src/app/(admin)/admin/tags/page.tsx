"use client"

import { useState, useEffect, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogFooter,
    DialogDescription,
} from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { createClient } from "@/lib/supabase/client"
import { slugify, formatDate } from "@/lib/utils"
import { toast } from "sonner"
import { Plus, Edit, Trash2, Tag as TagIcon } from "lucide-react"
import type { Tag } from "@/lib/types"

export default function AdminTagsPage() {
    const [tags, setTags] = useState<Tag[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [isDialogOpen, setIsDialogOpen] = useState(false)
    const [editingTag, setEditingTag] = useState<Tag | null>(null)
    const [formData, setFormData] = useState({
        name: "",
        slug: "",
    })
    const supabase = createClient()

    const fetchTags = useCallback(async () => {
        setIsLoading(true)
        const { data } = await supabase.from("tags").select("*").order("name")
        setTags(data || [])
        setIsLoading(false)
    }, [supabase])

    useEffect(() => {
        fetchTags()
    }, [fetchTags])

    const resetForm = () => {
        setFormData({ name: "", slug: "" })
        setEditingTag(null)
    }

    const openCreateDialog = () => {
        resetForm()
        setIsDialogOpen(true)
    }

    const openEditDialog = (tag: Tag) => {
        setEditingTag(tag)
        setFormData({
            name: tag.name,
            slug: tag.slug,
        })
        setIsDialogOpen(true)
    }

    const handleSubmit = async () => {
        if (!formData.name.trim()) {
            toast.error("Name is required")
            return
        }

        try {
            if (editingTag) {
                const slug = formData.slug.trim() || slugify(formData.name.trim())
                const { error } = await supabase
                    .from("tags")
                    .update({
                        name: formData.name.trim(),
                        slug,
                    })
                    .eq("id", editingTag.id)

                if (error) throw error
                toast.success("Tag updated")
            } else {
                const names = formData.name
                    .split(",")
                    .map((n) => n.trim())
                    .filter(Boolean)

                if (names.length === 0) {
                    toast.error("Name is required")
                    return
                }

                if (names.length === 1) {
                    const slug = formData.slug.trim() || slugify(names[0])
                    const { error } = await supabase.from("tags").insert({
                        name: names[0],
                        slug,
                    })

                    if (error) throw error
                    toast.success("Tag created")
                } else {
                    const inserts = names.map((name) => ({
                        name,
                        slug: slugify(name),
                    }))
                    const { error } = await supabase.from("tags").insert(inserts)

                    if (error) throw error
                    toast.success(`${names.length} tags created`)
                }
            }

            setIsDialogOpen(false)
            resetForm()
            fetchTags()
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : "Failed to save tag"
            toast.error(message)
        }
    }

    const handleDelete = async (id: string) => {
        if (!confirm("Are you sure? This will remove the tag from all posts.")) {
            return
        }

        const { error } = await supabase.from("tags").delete().eq("id", id)

        if (error) {
            toast.error("Failed to delete tag")
        } else {
            toast.success("Tag deleted")
            setTags((prev) => prev.filter((t) => t.id !== id))
        }
    }

    if (isLoading) {
        return (
            <div className="space-y-6">
                <Skeleton className="h-8 w-48" />
                <Skeleton className="h-96" />
            </div>
        )
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">Tags</h1>
                    <p className="text-muted-foreground">Label your posts with tags</p>
                </div>
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogTrigger asChild>
                        <Button onClick={openCreateDialog}>
                            <Plus className="h-4 w-4 mr-2" />
                            Add Tag
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>{editingTag ? "Edit Tag" : "Create Tag"}</DialogTitle>
                            <DialogDescription>
                                {editingTag
                                    ? "Update the tag details below."
                                    : "Add a tag or multiple tags separated by commas."}
                            </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                            <div className="space-y-2">
                                <Label htmlFor="name">Name</Label>
                                <Input
                                    id="name"
                                    value={formData.name}
                                    onChange={(e) =>
                                        setFormData((prev) => ({
                                            ...prev,
                                            name: e.target.value,
                                            slug: prev.slug || slugify(e.target.value),
                                         }))
                                    }
                                    placeholder={editingTag ? "JavaScript" : "JavaScript, TypeScript, React"}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="slug">Slug</Label>
                                <Input
                                    id="slug"
                                    value={formData.slug}
                                    onChange={(e) =>
                                        setFormData((prev) => ({ ...prev, slug: e.target.value }))
                                    }
                                    placeholder="javascript"
                                />
                            </div>
                        </div>
                        <DialogFooter>
                            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                                Cancel
                            </Button>
                            <Button onClick={handleSubmit}>
                                {editingTag ? "Update" : "Create"}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>

            {/* Quick view as badges */}
            <Card>
                <CardContent className="p-6">
                    <div className="flex flex-wrap gap-2">
                        {tags.map((tag) => (
                            <Badge key={tag.id} variant="secondary" className="text-sm">
                                #{tag.name}
                            </Badge>
                        ))}
                        {tags.length === 0 && (
                            <p className="text-muted-foreground">No tags created yet</p>
                        )}
                    </div>
                </CardContent>
            </Card>

            {/* Table */}
            <Card>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Name</TableHead>
                                <TableHead className="hidden md:table-cell">Slug</TableHead>
                                <TableHead className="hidden sm:table-cell">Created</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {tags.length > 0 ? (
                                tags.map((tag) => (
                                    <TableRow key={tag.id}>
                                        <TableCell className="font-medium">
                                            <div className="flex items-center gap-2">
                                                <TagIcon className="h-4 w-4 text-muted-foreground" />
                                                {tag.name}
                                            </div>
                                        </TableCell>
                                        <TableCell className="hidden md:table-cell text-muted-foreground">
                                            {tag.slug}
                                        </TableCell>
                                        <TableCell className="hidden sm:table-cell text-muted-foreground">
                                            {formatDate(tag.created_at)}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex items-center justify-end gap-1">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => openEditDialog(tag)}
                                                >
                                                    <Edit className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => handleDelete(tag.id)}
                                                    className="text-destructive hover:text-destructive"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={4} className="text-center py-12 text-muted-foreground">
                                        No tags yet. Create your first one!
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    )
}
