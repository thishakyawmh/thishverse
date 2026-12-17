"use client"

import Link from "next/link"
import Image from "next/image"
import { usePathname, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { ThemeToggle } from "@/components/theme-toggle"
import { useAuth } from "@/components/auth-provider"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"
import {
    LayoutDashboard,
    FileText,
    MessageSquare,
    Users,
    FolderOpen,
    Menu,
    LogOut,
    Home,
    ChevronRight,
} from "lucide-react"
import { useState, useEffect } from "react"

const allSidebarItems = [
    { label: "Dashboard", href: "/admin", icon: LayoutDashboard, roles: ["admin", "content_manager"] },
    { label: "Posts", href: "/admin/posts", icon: FileText, roles: ["admin", "content_manager"] },
    { label: "Categories", href: "/admin/categories", icon: FolderOpen, roles: ["admin"] },
    { label: "Comments", href: "/admin/comments", icon: MessageSquare, roles: ["admin"] },
    { label: "Users", href: "/admin/users", icon: Users, roles: ["admin"] },
]

function SidebarContent({ onItemClick, userRole }: { onItemClick?: () => void; userRole?: string }) {
    const pathname = usePathname()
    const sidebarItems = allSidebarItems.filter(item => item.roles.includes(userRole || "reader"))

    return (
        <div className="flex flex-col h-full bg-card">
            {/* Logo */}
            <div className="p-5 border-b border-border/50">
                <Link href="/admin" className="flex items-center gap-3 group">
                    <div className="relative h-10 w-10 transition-all duration-300 group-hover:scale-110">
                        <Image 
                            src="/images/logo.png" 
                            alt="ThishVerse Logo" 
                            fill 
                            sizes="40px"
                            className="object-contain"
                            priority
                        />
                    </div>
                    <div>
                        <div className="flex items-center gap-0.5 leading-none">
                            <span className="text-lg font-black tracking-tighter gradient-text" style={{ fontFamily: 'var(--font-google-sans), sans-serif' }}>Thish</span>
                            <span className="text-lg font-black tracking-tighter" style={{ fontFamily: 'var(--font-google-sans), sans-serif' }}>Verse</span>
                        </div>
                        <p className="text-[10px] text-muted-foreground font-black tracking-widest uppercase mt-0.5 opacity-70">
                            Dashboard
                        </p>
                    </div>
                </Link>
            </div>

            {/* Navigation */}
            <ScrollArea className="flex-1 px-3 py-4">
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest px-3 mb-3 opacity-60">Admin Menu</p>
                <nav className="space-y-1">
                    {sidebarItems.map((item) => {
                        const isActive = pathname === item.href ||
                            (item.href !== "/admin" && pathname.startsWith(item.href))
                        return (
                            <button
                                key={item.href}
                                onClick={onItemClick}
                                className="w-full"
                            >
                                <Link
                                    href={item.href}
                                    className={cn(
                                        "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold tracking-tight transition-all group",
                                        isActive
                                            ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20"
                                            : "text-muted-foreground hover:text-foreground hover:bg-muted"
                                    )}
                                >
                                    <item.icon className={cn("h-4 w-4 transition-colors", isActive ? "text-primary-foreground" : "group-hover:text-foreground")} />
                                    <span className="flex-1 text-left">{item.label}</span>
                                    {isActive && <ChevronRight className="h-3.5 w-3.5" />}
                                </Link>
                            </button>
                        )
                    })}
                </nav>
            </ScrollArea>

            <Separator className="opacity-50" />

            {/* Footer */}
            <div className="p-3">
                <Link
                    href="/"
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold text-muted-foreground hover:text-foreground hover:bg-muted transition-all"
                >
                    <Home className="h-4 w-4" />
                    Visit Website
                </Link>
            </div>
        </div>
    )
}

function AdminHeader() {
    const { profile, signOut } = useAuth()

    return (
        <header className="sticky top-0 z-50 h-16 border-b border-border/50 bg-background/80 backdrop-blur-xl w-full">
            <div className="flex h-full items-center justify-between px-4 sm:px-6 md:px-8 w-full">
                {/* Mobile menu trigger */}
                <Sheet>
                    <SheetTrigger asChild className="lg:hidden">
                        <Button variant="ghost" size="icon" className="rounded-full">
                            <Menu className="h-5 w-5" />
                        </Button>
                    </SheetTrigger>
                    <SheetContent side="left" className="w-[300px] p-0 rounded-r-3xl border-r border-border/50 overflow-hidden">
                        <SheetHeader className="sr-only">
                            <SheetTitle>Admin Navigation</SheetTitle>
                        </SheetHeader>
                        <SidebarContent userRole={profile?.role} />
                    </SheetContent>
                </Sheet>

                <div className="lg:hidden flex items-center gap-2">
                    <div className="relative h-6 w-6">
                        <Image 
                            src="/images/logo.png" 
                            alt="Logo" 
                            fill 
                            sizes="24px"
                            className="object-contain" 
                        />
                    </div>
                    <span className="text-base font-black tracking-tighter" style={{ fontFamily: 'var(--font-google-sans), sans-serif' }}>
                        <span className="gradient-text">THISH</span>VERSE
                    </span>
                </div>

                <div className="ml-auto flex items-center gap-3">
                    <ThemeToggle />

                    {profile && (
                        <div className="flex items-center gap-3 pl-3 border-l border-border/50">
                            <div className="hidden sm:block text-right">
                                <p className="text-sm font-bold leading-none">{profile.full_name}</p>
                                <p className="text-[10px] text-muted-foreground mt-0.5 uppercase tracking-widest font-black opacity-60">{profile.role}</p>
                            </div>
                            <Avatar className="h-9 w-9 ring-2 ring-primary/10">
                                <AvatarImage src={profile.avatar_url || ""} />
                                <AvatarFallback className="bg-primary/10 text-primary text-xs font-black">
                                    {profile.full_name?.charAt(0) || "U"}
                                </AvatarFallback>
                            </Avatar>
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={signOut}
                                className="h-9 w-9 rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                            >
                                <LogOut className="h-4 w-4" />
                            </Button>
                        </div>
                    )}
                </div>
            </div>
        </header>
    )
}

function AdminContent({ children }: { children: React.ReactNode }) {
    const { profile, loading, user } = useAuth()
    const router = useRouter()
    const pathname = usePathname()
    const [mounted, setMounted] = useState(false)
    const [timedOut, setTimedOut] = useState(false)

    useEffect(() => {
        setMounted(true)
        const timeout = setTimeout(() => setTimedOut(true), 10000)
        return () => clearTimeout(timeout)
    }, [])

    useEffect(() => {
        // Redirect if not logged in (and not loading)
        if (mounted && !loading && !user) {
            router.replace("/")
            return
        }

        if (mounted && !loading && profile) {
            const currentItem = allSidebarItems.find(item =>
                pathname === item.href || (item.href !== "/admin" && pathname.startsWith(item.href))
            )
            if (currentItem && !currentItem.roles.includes(profile.role)) {
                router.push("/admin/posts")
            }
        }
    }, [mounted, loading, profile, user, pathname, router])

    const LoadingView = (
        <div className="flex min-h-screen items-center justify-center bg-background">
            <div className="text-center space-y-4">
                <div className="relative h-16 w-16 mx-auto">
                    <Image
                        src="/images/logo.png"
                        alt="Loading"
                        fill
                        sizes="64px"
                        className="object-contain animate-[spin_5s_linear_infinite]"
                    />
                </div>
                <div className="flex flex-col items-center">
                    <span className="text-xl font-black tracking-tighter" style={{ fontFamily: 'var(--font-google-sans), sans-serif' }}>
                        <span className="gradient-text">THISH</span>VERSE
                    </span>
                    <p className="text-[10px] text-muted-foreground font-black uppercase tracking-widest mt-1 opacity-60">
                        Admin Access
                    </p>
                </div>
            </div>
        </div>
    )

    if (!mounted || (loading && !timedOut)) {
        return LoadingView
    }

    // Unauthenticated: Redirecting (handled in useEffect, show loader here)
    if (!user) {
        return LoadingView
    }

    // Role check
    if (!profile || (profile.role !== "admin" && profile.role !== "content_manager")) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-background hero-pattern p-4">
                <div className="text-center w-full max-w-sm px-6 py-10 rounded-3xl border border-border/50 bg-card/50 backdrop-blur-sm shadow-xl">
                    <div className="h-14 w-14 rounded-2xl bg-destructive/10 flex items-center justify-center mx-auto mb-4 font-black text-2xl text-destructive">
                        !
                    </div>
                    <h1 className="text-xl font-black mb-2 tracking-tight" style={{ fontFamily: 'var(--font-google-sans), sans-serif' }}>Access Denied</h1>
                    <p className="text-sm text-muted-foreground mb-6 leading-relaxed font-medium">
                        {profile?.role === "reader"
                            ? "Your account has Reader access. Admin features are reserved for ThishVerse staff."
                            : "You don't have permission to access the admin dashboard."}
                    </p>

                    <div className="flex gap-2 justify-center">
                        <Button asChild size="sm" className="rounded-full px-6 font-bold shadow-lg shadow-primary/20">
                            <Link href="/">Back to Site</Link>
                        </Button>
                        <Button variant="outline" size="sm" className="rounded-full px-6 font-bold" onClick={() => window.location.reload()}>
                            Retry
                        </Button>
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="flex min-h-screen bg-background text-foreground w-full overflow-x-hidden">
            {/* Desktop Sidebar */}
            <aside className="hidden lg:flex lg:w-60 lg:flex-col lg:fixed lg:inset-y-0 border-r border-border/50 bg-background z-30">
                <SidebarContent userRole={profile.role} />
            </aside>

            {/* Main Content */}
            <div className="flex-1 lg:pl-60 min-w-0 w-full flex flex-col">
                <AdminHeader />
                <main className="p-4 sm:p-6 md:p-8 flex-1 min-w-0 w-full">{children}</main>
            </div>
        </div>
    )
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
    return <AdminContent>{children}</AdminContent>
}
