"use client"

import { useState, useEffect } from "react"
import { supabase } from "@/lib/supabase/client"
import { Heart } from "lucide-react"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import { useAuth } from "@/components/auth-provider"

interface LikeButtonProps {
    postId: string
    initialLikes?: number
    initialLiked?: boolean
}

export function LikeButton({ postId, initialLikes = 0, initialLiked = false }: LikeButtonProps) {
    const { user } = useAuth()
    const [likes, setLikes] = useState(initialLikes)
    const [isLiked, setIsLiked] = useState(initialLiked)
    const [isLoading, setIsLoading] = useState(false)

    useEffect(() => {
        const checkLikeStatus = async () => {
            if (!user || !supabase) return
            
            const { data, error } = await supabase
                .from("post_likes")
                .select("id")
                .eq("post_id", postId)
                .eq("user_id", user.id)
                .maybeSingle()

            if (data) setIsLiked(true)
        }

        checkLikeStatus()
    }, [postId, user])

    const toggleLike = async () => {
        if (!user) {
            toast.error("Please sign in to like posts")
            return
        }

        setIsLoading(true)
        try {
            if (!supabase) return
            if (isLiked) {
                const { error } = await supabase
                    .from("post_likes")
                    .delete()
                    .eq("post_id", postId)
                    .eq("user_id", user.id)

                if (error) throw error
                setLikes(prev => prev - 1)
                setIsLiked(false)
            } else {
                const { error } = await supabase
                    .from("post_likes")
                    .insert({ post_id: postId, user_id: user.id })

                if (error) throw error
                setLikes(prev => prev + 1)
                setIsLiked(true)
            }
        } catch (error: any) {
            toast.error(error.message || "Failed to update like")
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <button
            onClick={toggleLike}
            disabled={isLoading}
            className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-all text-sm font-medium",
                isLiked 
                    ? "bg-red-500/10 text-red-500 hover:bg-red-500/20" 
                    : "bg-muted text-muted-foreground hover:bg-muted/80"
            )}
        >
            <Heart className={cn("h-4 w-4 transition-all", isLiked && "fill-current scale-110")} />
            <span>{likes}</span>
        </button>
    )
}
