import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { createClient } from "@/lib/supabase/server"
import { formatNumber } from "@/lib/utils"
import {
    FileText,
    Eye,
    Heart,
    MessageSquare,
    AlertCircle,
    Users,
    TrendingUp,
} from "lucide-react"
import Link from "next/link"

export const dynamic = "force-dynamic"

async function getDashboardStats(userId?: string) {
    const supabase = await createClient()
    const { data } = await supabase.rpc("get_dashboard_stats", userId ? { target_user_id: userId } : {})
    return data?.[0] || { total_posts: 0, total_views: 0, total_likes: 0, total_comments: 0, pending_comments: 0, total_users: 0 }
}

async function getAnalytics(days: number = 7, userId?: string) {
    const supabase = await createClient()
    const { data } = await supabase.rpc("get_analytics", userId ? { days_back: days, target_user_id: userId } : { days_back: days })
    return data || []
}

async function getTopPosts(userId?: string) {
    const supabase = await createClient()
    const { data } = await supabase.rpc("get_top_posts_by_views", userId ? { limit_count: 5, target_user_id: userId } : { limit_count: 5 })
    return data || []
}

async function getRecentComments(userId?: string) {
    const supabase = await createClient()

    let query = supabase
        .from("comments")
        .select(`
      id,
      content,
      status,
      created_at,
      user:profiles!comments_user_id_fkey(full_name),
      post:posts!comments_post_id_fkey(title, slug, author_id)
    `)

    if (userId) {
        query = query.eq("post.author_id", userId)
    }

    const { data } = await query
        .order("created_at", { ascending: false })
        .limit(5)

    return data || []
}

export default async function AdminDashboard() {
    const supabase = await createClient()
    const { data: { user: authUser } } = await supabase.auth.getUser()

    // Get profile for role
    const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", authUser?.id)
        .single()

    const isContentManager = profile?.role === "content_manager"
    const userId = isContentManager ? authUser?.id : undefined

    const [stats, analytics, topPosts, recentComments] = await Promise.all([
        getDashboardStats(userId),
        getAnalytics(7, userId),
        getTopPosts(userId),
        getRecentComments(userId),
    ])

    const statCards = [
        { label: "Total Posts", value: stats.total_posts, icon: FileText, color: "text-blue-500" },
        { label: "Total Views", value: stats.total_views, icon: Eye, color: "text-green-500" },
        { label: "Total Likes", value: stats.total_likes, icon: Heart, color: "text-red-500" },
        { label: "Total Comments", value: stats.total_comments, icon: MessageSquare, color: "text-purple-500" },
        { label: "Pending Comments", value: stats.pending_comments, icon: AlertCircle, color: "text-amber-500" },
        ...(profile?.role === "admin" ? [{ label: "Total Users", value: stats.total_users, icon: Users, color: "text-cyan-500" }] : []),
    ]

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-bold">Dashboard</h1>
                <p className="text-muted-foreground">Welcome back! Here&apos;s what&apos;s happening.</p>
            </div>

            {/* Stats Grid */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {statCards.map((stat) => (
                    <Card key={stat.label}>
                        <CardContent className="p-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-muted-foreground">{stat.label}</p>
                                    <p className="text-3xl font-bold">{formatNumber(stat.value)}</p>
                                </div>
                                <div className={`h-12 w-12 rounded-full bg-muted flex items-center justify-center ${stat.color}`}>
                                    <stat.icon className="h-6 w-6" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                {/* Analytics Chart Placeholder */}
                <Card className="lg:col-span-2">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <TrendingUp className="h-5 w-5" />
                            Last 7 Days Activity
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="h-64 flex items-end justify-between gap-2 sm:gap-4 pt-6">
                            {analytics.length > 0 ? (
                                (() => {
                                    const maxViews = Math.max(...analytics.map((d: { views: number }) => d.views), 1)
                                    return analytics.map((day: { date: string; views: number; likes: number; comments: number }, index: number) => {
                                        const heightPercent = day.views > 0 ? Math.max((day.views / maxViews) * 100, 8) : 4

                                        return (
                                            <div key={index} className="h-full flex-1 flex flex-col items-center gap-2">
                                                <div className="flex-1 min-h-0 w-full flex flex-col items-center justify-end gap-1.5">
                                                    <span className="text-[11px] font-medium text-muted-foreground tabular-nums">
                                                        {formatNumber(day.views)}
                                                    </span>
                                                    <div className="w-full max-w-10 flex-1 min-h-0 rounded-t-md bg-muted/30 flex items-end overflow-hidden">
                                                        <div
                                                            className={`w-full min-h-[4px] rounded-t-md transition-all duration-300 ${
                                                                day.views > 0 ? "bg-primary" : "bg-primary/25"
                                                            }`}
                                                            style={{ height: `${heightPercent}%` }}
                                                            title={`${day.date}: ${day.views} views`}
                                                        />
                                                    </div>
                                                </div>
                                                <span className="text-xs text-muted-foreground shrink-0">
                                                    {new Date(`${day.date}T00:00:00Z`).toLocaleDateString('en', { weekday: 'short', timeZone: 'UTC' })}
                                                </span>
                                            </div>
                                        )
                                    })
                                })()
                            ) : (
                                <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                                    No data available
                                </div>
                            )}
                        </div>
                        <div className="flex items-center justify-center gap-6 mt-4 text-sm">
                            <div className="flex items-center gap-2">
                                <div className="h-3 w-3 rounded-sm bg-primary" />
                                <span className="text-muted-foreground">Views</span>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Top Posts */}
                <Card>
                    <CardHeader>
                        <CardTitle>Top Posts by Views</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {topPosts.length > 0 ? (
                            <div className="space-y-4">
                                {topPosts.map((post: { id: string; title: string; slug: string; view_count: number }, index: number) => (
                                    <div key={post.id} className="flex items-center gap-4">
                                        <span className="text-2xl font-bold text-muted-foreground w-6">
                                            {index + 1}
                                        </span>
                                        <div className="flex-1 min-w-0">
                                            <Link
                                                href={`/admin/posts/${post.id}`}
                                                className="font-medium hover:text-primary truncate block"
                                            >
                                                {post.title}
                                            </Link>
                                        </div>
                                        <div className="flex items-center gap-1 text-muted-foreground">
                                            <Eye className="h-4 w-4" />
                                            <span>{formatNumber(post.view_count)}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-muted-foreground text-center py-8">
                                No posts yet
                            </p>
                        )}
                    </CardContent>
                </Card>

                {/* Recent Comments */}
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <CardTitle>Recent Comments</CardTitle>
                        <Link href="/admin/comments" className="text-sm text-primary hover:underline">
                            View all
                        </Link>
                    </CardHeader>
                    <CardContent>
                        {recentComments.length > 0 ? (
                            <div className="space-y-4">
                                {recentComments.map((comment) => {
                                    const user = comment.user as unknown as { full_name: string } | null
                                    const post = comment.post as unknown as { title: string; slug: string } | null
                                    return (
                                        <div key={comment.id} className="space-y-1">
                                            <div className="flex items-center justify-between">
                                                <span className="font-medium text-sm">
                                                    {user?.full_name || "Anonymous"}
                                                </span>
                                                <span className={`text-xs px-2 py-0.5 rounded-full ${comment.status === "approved"
                                                    ? "bg-green-500/10 text-green-500"
                                                    : comment.status === "pending"
                                                        ? "bg-amber-500/10 text-amber-500"
                                                        : "bg-red-500/10 text-red-500"
                                                    }`}>
                                                    {comment.status}
                                                </span>
                                            </div>
                                            <p className="text-sm text-muted-foreground line-clamp-2">
                                                {comment.content}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                on <span className="text-foreground">{post?.title}</span>
                                            </p>
                                        </div>
                                    )
                                })}
                            </div>
                        ) : (
                            <p className="text-muted-foreground text-center py-8">
                                No comments yet
                            </p>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
