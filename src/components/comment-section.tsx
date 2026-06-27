"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { supabase } from "@/lib/supabase/client"
import { useAuth } from "@/components/auth-provider"
import { formatDate } from "@/lib/utils"
import { toast } from "sonner"
import { MessageSquare, AlertCircle } from "lucide-react"
import type { Comment, Profile } from "@/lib/types"

interface CommentSectionProps {
    postId: string
    initialComments: (Comment & { user: Profile })[]
}

export function CommentSection({ postId, initialComments }: CommentSectionProps) {
    const { user, profile, signInWithGoogle } = useAuth()
    const [comments] = useState(initialComments)
    const [newComment, setNewComment] = useState("")
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [pendingComment, setPendingComment] = useState<string | null>(null)

    const handleSubmitComment = async (e: React.FormEvent) => {
        e.preventDefault()

        if (!user) {
            toast("Please sign in to comment", {
                action: {
                    label: "Sign In",
                    onClick: signInWithGoogle,
                },
            })
            return
        }

        if (!newComment.trim()) {
            toast.error("Please enter a comment")
            return
        }

        if (newComment.length > 1000) {
            toast.error("Comment is too long (max 1000 characters)")
            return
        }

        setIsSubmitting(true)

        try {
            if (!supabase) return
            // Use shared supabase singleton
            const { error } = await supabase.from("comments").insert({
                post_id: postId,
                user_id: user.id,
                content: newComment.trim(),
                status: "pending",
            })

            if (error) throw error

            setPendingComment(newComment.trim())
            setNewComment("")
            toast.success("Comment submitted for review")
        } catch {
            toast.error("Failed to submit comment")
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <MessageSquare className="h-5 w-5" />
                    Comments ({comments.length})
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                {/* Comment Form */}
                <form onSubmit={handleSubmitComment} className="space-y-4">
                    {user && profile ? (
                        <div className="flex gap-3">
                            <Avatar className="h-10 w-10">
                                <AvatarImage src={profile.avatar_url || ""} />
                                <AvatarFallback>
                                    {profile.full_name?.charAt(0) || "U"}
                                </AvatarFallback>
                            </Avatar>
                            <div className="flex-1 space-y-2">
                                <Textarea
                                    placeholder="Share your thoughts..."
                                    value={newComment}
                                    onChange={(e) => setNewComment(e.target.value)}
                                    rows={3}
                                    disabled={isSubmitting}
                                />
                                <div className="flex justify-between items-center">
                                    <span className="text-xs text-muted-foreground">
                                        {newComment.length}/1000
                                    </span>
                                    <Button type="submit" disabled={isSubmitting || !newComment.trim()}>
                                        {isSubmitting ? "Submitting..." : "Post Comment"}
                                    </Button>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="text-center py-6 bg-muted/50 rounded-lg">
                            <p className="text-muted-foreground mb-3">
                                Sign in to join the conversation
                            </p>
                            <Button type="button" onClick={signInWithGoogle}>
                                Continue with Google
                            </Button>
                        </div>
                    )}
                </form>

                {/* Pending Comment Notice */}
                {pendingComment && (
                    <div className="flex gap-3 p-4 bg-amber-500/10 border border-amber-500/20 rounded-lg">
                        <AlertCircle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                        <div>
                            <p className="text-sm font-medium text-amber-500">
                                Your comment is pending approval
                            </p>
                            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                                &ldquo;{pendingComment}&rdquo;
                            </p>
                        </div>
                    </div>
                )}

                {/* Comments List */}
                {comments.length > 0 ? (
                    <div className="space-y-4 pt-4 border-t">
                        {comments.map((comment) => (
                            <div key={comment.id} className="flex gap-3">
                                <Avatar className="h-10 w-10">
                                    <AvatarImage src={comment.user?.avatar_url || ""} />
                                    <AvatarFallback>
                                        {comment.user?.full_name?.charAt(0) || "U"}
                                    </AvatarFallback>
                                </Avatar>
                                <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="font-medium text-sm">
                                            {comment.user?.full_name || "Anonymous"}
                                        </span>
                                        <span className="text-xs text-muted-foreground">
                                            {formatDate(comment.created_at)}
                                        </span>
                                    </div>
                                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                                        {comment.content}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-8 text-muted-foreground">
                        <MessageSquare className="h-8 w-8 mx-auto mb-2 opacity-50" />
                        <p>No comments yet. Be the first to comment!</p>
                    </div>
                )}
            </CardContent>
        </Card>
    )
}

export function CommentSectionSkeleton() {
    return (
        <Card>
            <CardHeader>
                <Skeleton className="h-6 w-32" />
            </CardHeader>
            <CardContent className="space-y-4">
                <Skeleton className="h-24 w-full" />
                <div className="space-y-4">
                    {Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} className="flex gap-3">
                            <Skeleton className="h-10 w-10 rounded-full" />
                            <div className="flex-1 space-y-2">
                                <Skeleton className="h-4 w-32" />
                                <Skeleton className="h-16 w-full" />
                            </div>
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    )
}
