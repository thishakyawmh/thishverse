"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { useAuth } from "@/components/auth-provider"
import { supabase } from "@/lib/supabase/client"
import { formatDate, formatNumber } from "@/lib/utils"
import { Heart, MessageSquare, Calendar, LogOut } from "lucide-react"

export default function ProfilePage() {
    const router = useRouter()
    const { user, profile, loading, signOut, refreshProfile } = useAuth()
    const [stats, setStats] = useState({ likes: 0, comments: 0 })
    const [isLoadingStats, setIsLoadingStats] = useState(true)

    // Ensure profile is loaded if user exists
    useEffect(() => {
        if (!loading && user && !profile) {
            refreshProfile()
        }
    }, [loading, user, profile, refreshProfile])

    useEffect(() => {
        if (!loading && !user) {
            router.push("/")
        }
    }, [loading, user, router])

    useEffect(() => {
        const fetchStats = async () => {
            if (!user || !supabase) return

            const [likesRes, commentsRes] = await Promise.all([
                supabase
                    .from("post_likes")
                    .select("id", { count: "exact" })
                    .eq("user_id", user.id),
                supabase
                    .from("comments")
                    .select("id", { count: "exact" })
                    .eq("user_id", user.id),
            ])

            setStats({
                likes: likesRes.count || 0,
                comments: commentsRes.count || 0,
            })
            setIsLoadingStats(false)
        }

        fetchStats()
    }, [user])

    if (loading || !profile) {
        return (
            <div className="container mx-auto px-6 md:px-8 py-12">
                <div className="max-w-2xl mx-auto">
                    <Card>
                        <CardContent className="p-8">
                            <div className="flex items-center gap-6 mb-8">
                                <Skeleton className="h-24 w-24 rounded-full" />
                                <div className="space-y-2">
                                    <Skeleton className="h-6 w-48" />
                                    <Skeleton className="h-4 w-32" />
                                </div>
                            </div>
                            <Skeleton className="h-32 w-full" />
                        </CardContent>
                    </Card>
                </div>
            </div>
        )
    }

    return (
        <div className="container mx-auto px-6 md:px-8 py-12">
            <div className="max-w-2xl mx-auto space-y-6">
                {/* Profile Card */}
                <Card>
                    <CardContent className="p-8">
                        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
                            <Avatar className="h-24 w-24">
                                <AvatarImage src={profile.avatar_url || ""} />
                                <AvatarFallback className="text-2xl">
                                    {profile.full_name?.charAt(0) || "U"}
                                </AvatarFallback>
                            </Avatar>

                            <div className="text-center sm:text-left flex-1">
                                <div className="flex items-center justify-center sm:justify-start gap-2 mb-1">
                                    <h1 className="text-2xl font-bold">{profile.full_name}</h1>
                                    <Badge variant={profile.role === "admin" ? "default" : "secondary"}>
                                        {profile.role}
                                    </Badge>
                                </div>
                                <p className="text-muted-foreground">{profile.email}</p>
                                <p className="text-sm text-muted-foreground flex items-center justify-center sm:justify-start gap-1 mt-2">
                                    <Calendar className="h-4 w-4" />
                                    Joined {formatDate(profile.created_at)}
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Activity Stats */}
                <div className="grid grid-cols-2 gap-4">
                    <Card>
                        <CardContent className="p-6 flex items-center gap-4">
                            <div className="h-12 w-12 rounded-full bg-red-500/10 flex items-center justify-center">
                                <Heart className="h-6 w-6 text-red-500" />
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground">Posts Liked</p>
                                <div className="text-2xl font-bold">
                                    {isLoadingStats ? (
                                        <Skeleton className="h-8 w-12" />
                                    ) : (
                                        formatNumber(stats.likes)
                                    )}
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="p-6 flex items-center gap-4">
                            <div className="h-12 w-12 rounded-full bg-blue-500/10 flex items-center justify-center">
                                <MessageSquare className="h-6 w-6 text-blue-500" />
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground">Comments</p>
                                <div className="text-2xl font-bold">
                                    {isLoadingStats ? (
                                        <Skeleton className="h-8 w-12" />
                                    ) : (
                                        formatNumber(stats.comments)
                                    )}
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Sign Out */}
                <Card>
                    <CardHeader>
                        <CardTitle>Account Actions</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Button variant="outline" onClick={signOut} className="w-full sm:w-auto">
                            <LogOut className="h-4 w-4 mr-2" />
                            Sign Out
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
