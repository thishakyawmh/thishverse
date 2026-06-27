"use client"

import { useState, useEffect, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Skeleton } from "@/components/ui/skeleton"
import { createClient } from "@/lib/supabase/client"
import { formatDate, truncate } from "@/lib/utils"
import { toast } from "sonner"
import { Check, X, Trash2, MessageSquare, ExternalLink } from "lucide-react"
import Link from "next/link"

interface CommentWithRelations {
    id: string
    content: string
    status: "pending" | "approved" | "rejected"
    created_at: string
    user: {
        id: string
        full_name: string | null
        avatar_url: string | null
        email: string
    } | null
    post: {
        id: string
        title: string
        slug: string
        language: string
    } | null
}

export default function AdminCommentsPage() {
    const [comments, setComments] = useState<CommentWithRelations[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [activeTab, setActiveTab] = useState("pending")
    const supabase = createClient()

    const fetchComments = useCallback(async () => {
        setIsLoading(true)
        const { data, error } = await supabase
            .from("comments")
            .select(`
        id,
        content,
        status,
        created_at,
        user:profiles!comments_user_id_fkey(id, full_name, avatar_url, email),
        post:posts!comments_post_id_fkey(id, title, slug, language)
      `)
            .order("created_at", { ascending: false })

        if (!error && data) {
            // Transform the data to match our expected type
            const transformedData: CommentWithRelations[] = data.map((item) => ({
                id: item.id,
                content: item.content,
                status: item.status as "pending" | "approved" | "rejected",
                created_at: item.created_at,
                user: item.user as unknown as CommentWithRelations["user"],
                post: item.post as unknown as CommentWithRelations["post"],
            }))
            setComments(transformedData)
        }
        setIsLoading(false)
    }, [supabase])

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        fetchComments()
    }, [fetchComments])

    const updateStatus = async (commentId: string, status: "approved" | "rejected") => {
        const { error } = await supabase
            .from("comments")
            .update({ status })
            .eq("id", commentId)

        if (error) {
            toast.error("Failed to update comment")
        } else {
            toast.success(`Comment ${status}`)
            setComments((prev) =>
                prev.map((c) => (c.id === commentId ? { ...c, status } : c))
            )
        }
    }

    const deleteComment = async (commentId: string) => {
        const { error } = await supabase
            .from("comments")
            .delete()
            .eq("id", commentId)

        if (error) {
            toast.error("Failed to delete comment")
        } else {
            toast.success("Comment deleted")
            setComments((prev) => prev.filter((c) => c.id !== commentId))
        }
    }

    const filteredComments = comments.filter((c) => {
        if (activeTab === "all") return true
        return c.status === activeTab
    })

    const counts = {
        all: comments.length,
        pending: comments.filter((c) => c.status === "pending").length,
        approved: comments.filter((c) => c.status === "approved").length,
        rejected: comments.filter((c) => c.status === "rejected").length,
    }

    if (isLoading) {
        return (
            <div className="space-y-6">
                <Skeleton className="h-8 w-48" />
                <Skeleton className="h-12 w-full" />
                <div className="space-y-4">
                    {[1, 2, 3].map((i) => (
                        <Skeleton key={i} className="h-32 w-full" />
                    ))}
                </div>
            </div>
        )
    }

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold">Comments</h1>
                <p className="text-muted-foreground">Moderate user comments</p>
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList>
                    <TabsTrigger value="pending" className="gap-2">
                        Pending
                        {counts.pending > 0 && (
                            <Badge variant="secondary" className="ml-1">
                                {counts.pending}
                            </Badge>
                        )}
                    </TabsTrigger>
                    <TabsTrigger value="approved">Approved ({counts.approved})</TabsTrigger>
                    <TabsTrigger value="rejected">Rejected ({counts.rejected})</TabsTrigger>
                    <TabsTrigger value="all">All ({counts.all})</TabsTrigger>
                </TabsList>

                <TabsContent value={activeTab} className="mt-6">
                    {filteredComments.length > 0 ? (
                        <div className="space-y-4">
                            {filteredComments.map((comment) => (
                                <Card key={comment.id}>
                                    <CardContent className="p-6">
                                        <div className="flex gap-4">
                                            <Avatar className="h-10 w-10">
                                                <AvatarImage src={comment.user?.avatar_url || ""} />
                                                <AvatarFallback>
                                                    {comment.user?.full_name?.charAt(0) || "U"}
                                                </AvatarFallback>
                                            </Avatar>

                                            <div className="flex-1 space-y-2">
                                                <div className="flex items-start justify-between gap-4">
                                                    <div>
                                                        <div className="flex items-center gap-2">
                                                            <span className="font-medium">
                                                                {comment.user?.full_name || "Anonymous"}
                                                            </span>
                                                            <Badge
                                                                variant={
                                                                    comment.status === "approved"
                                                                        ? "default"
                                                                        : comment.status === "pending"
                                                                            ? "secondary"
                                                                            : "destructive"
                                                                }
                                                            >
                                                                {comment.status}
                                                            </Badge>
                                                        </div>
                                                        <p className="text-sm text-muted-foreground">
                                                            {comment.user?.email} • {formatDate(comment.created_at)}
                                                        </p>
                                                    </div>

                                                    <div className="flex items-center gap-1 shrink-0">
                                                        {comment.status === "pending" && (
                                                            <>
                                                                <Button
                                                                    variant="ghost"
                                                                    size="icon"
                                                                    onClick={() => updateStatus(comment.id, "approved")}
                                                                    className="text-green-600 hover:text-green-700 hover:bg-green-50"
                                                                >
                                                                    <Check className="h-4 w-4" />
                                                                </Button>
                                                                <Button
                                                                    variant="ghost"
                                                                    size="icon"
                                                                    onClick={() => updateStatus(comment.id, "rejected")}
                                                                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                                                >
                                                                    <X className="h-4 w-4" />
                                                                </Button>
                                                            </>
                                                        )}
                                                        {comment.status === "approved" && (
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                onClick={() => updateStatus(comment.id, "rejected")}
                                                                className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                                            >
                                                                <X className="h-4 w-4" />
                                                            </Button>
                                                        )}
                                                        {comment.status === "rejected" && (
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                onClick={() => updateStatus(comment.id, "approved")}
                                                                className="text-green-600 hover:text-green-700 hover:bg-green-50"
                                                            >
                                                                <Check className="h-4 w-4" />
                                                            </Button>
                                                        )}
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            onClick={() => deleteComment(comment.id)}
                                                            className="text-destructive hover:text-destructive hover:bg-destructive/10"
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    </div>
                                                </div>

                                                <p className="text-sm whitespace-pre-wrap">{comment.content}</p>

                                                {comment.post && (
                                                    <div className="pt-2 border-t">
                                                        <Link
                                                            href={`/${comment.post.language || "en"}/posts/${comment.post.slug}`}
                                                            target="_blank"
                                                            className="text-sm text-muted-foreground hover:text-primary flex items-center gap-1"
                                                        >
                                                            On: {truncate(comment.post.title, 60)}
                                                            <ExternalLink className="h-3 w-3" />
                                                        </Link>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    ) : (
                        <Card>
                            <CardContent className="py-12 text-center">
                                <MessageSquare className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                                <p className="text-muted-foreground">
                                    No {activeTab === "all" ? "" : activeTab} comments
                                </p>
                            </CardContent>
                        </Card>
                    )}
                </TabsContent>
            </Tabs>
        </div>
    )
}
