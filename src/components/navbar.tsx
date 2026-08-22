"use client"

import Link from "next/link"
import Image from "next/image"
import { usePathname } from "next/navigation"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from "@/components/ui/sheet"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { ThemeToggle } from "@/components/theme-toggle"
import { useAuth } from "@/components/auth-provider"
import { cn } from "@/lib/utils"
import { Menu, Search, X, User, LogOut, Shield, Globe, LayoutDashboard, ChevronDown } from "lucide-react"
import { LANGUAGE_CONFIG, type Language } from "@/lib/language"

const baseNavLinks = [
    { label: "Home", href: "/" },
    { label: "Blog", href: "/posts" },
    { label: "About", href: "/about" },
    { label: "Contact", href: "/contact" },
]

export function Navbar() {
    const pathname = usePathname()
    const segments = pathname.split("/").filter(Boolean)
    const isBlogPostPage = segments.length >= 3 && segments[1] === "posts" && segments[2] !== "id"
    const lang = (pathname.split("/")[1] === "si" ? "si" : "en") as Language
    const langConfig = LANGUAGE_CONFIG[lang]
    const otherLang = lang === "en" ? "si" : "en"
    const otherLangConfig = LANGUAGE_CONFIG[otherLang]
    const navLinks = baseNavLinks.map(l => ({ ...l, href: `/${lang}${l.href === "/" ? "" : l.href}` }))
    const { user, profile, loading, signInWithGoogle, signOut } = useAuth()
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
    const [searchOpen, setSearchOpen] = useState(false)
    const [mounted, setMounted] = useState(false)
    const [scrolled, setScrolled] = useState(false)

    useEffect(() => {
        setMounted(true)
        const handleScroll = () => {
            setScrolled(window.scrollY > 10)
        }
        window.addEventListener("scroll", handleScroll, { passive: true })
        return () => window.removeEventListener("scroll", handleScroll)
    }, [])

    return (
        <header className={cn(
            "sticky top-0 z-50 w-full transition-all duration-300",
            scrolled
                ? "bg-background/85 backdrop-blur-xl border-b shadow-sm"
                : "bg-background/60 backdrop-blur-md"
        )}>
            <div className="container mx-auto px-6 md:px-8">
                <div className="flex h-16 sm:h-18 items-center justify-between py-2">
                    {/* Logo Section */}
                    <div className="flex-1 flex justify-start">
                        <Link href={`/${lang}`} className="flex items-center gap-3 group">
                            <div className="relative h-10 w-10 transition-all duration-300 group-hover:scale-110">
                                <img
                                    src="/images/logo.png?v=3"
                                    alt="ThishVerse Logo"
                                    className="h-full w-full object-contain drop-shadow-sm group-hover:drop-shadow-md"
                                />
                            </div>
                            <div className="flex flex-col text-left">
                                <span className="text-lg sm:text-xl font-bold tracking-tight" style={{ fontFamily: 'var(--font-poppins), sans-serif' }}>
                                    <span className="gradient-text">THISH</span>
                                    <span className="text-foreground">VERSE</span>
                                </span>
                            </div>
                        </Link>
                    </div>

                    {/* Desktop Navigation */}
                    <nav className="hidden md:flex items-center gap-6">
                        {navLinks.map((link) => {
                            const isActive = pathname === link.href
                            return (
                                <Link
                                    key={link.href}
                                    href={link.href}
                                    className={cn(
                                        "text-sm font-medium transition-colors duration-200",
                                        isActive
                                            ? "text-primary font-semibold"
                                            : "text-muted-foreground hover:text-foreground"
                                    )}
                                >
                                    {link.label}
                                </Link>
                            )
                        })}
                    </nav>

                    {/* Right Side Actions */}
                    <div className="flex-1 flex justify-end items-center gap-1.5 sm:gap-2">
                        {/* Compact Language Switcher */}
                        {!isBlogPostPage && (
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="outline" size="sm" className="hidden sm:flex rounded-lg gap-2 text-xs font-semibold px-3 border-border/50 hover:bg-accent">
                                        {lang.toUpperCase()}
                                        <ChevronDown className="h-3 w-3 opacity-50" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-56 p-2 rounded-2xl shadow-xl border-border/50">
                                    <DropdownMenuItem asChild className={`flex flex-col items-start gap-1 p-3 rounded-xl cursor-pointer ${lang === 'en' ? 'bg-primary/5 border-primary/10' : ''}`}>
                                        <Link href={pathname.replace(`/${lang}`, '/en') || '/en'}>
                                            <div className="flex items-center gap-2">
                                                <span className="font-bold text-sm">Global</span>
                                            </div>
                                            <span className="text-[10px] text-muted-foreground uppercase tracking-widest leading-none">Read in English</span>
                                        </Link>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem asChild className={`flex flex-col items-start gap-1 p-3 mt-1 rounded-xl cursor-pointer ${lang === 'si' ? 'bg-primary/5 border-primary/10' : ''}`}>
                                        <Link href={pathname.replace(`/${lang}`, '/si') || '/si'}>
                                            <div className="flex items-center gap-2">
                                                <span className="font-bold text-sm">Sri Lankan</span>
                                            </div>
                                            <span className="text-[10px] text-muted-foreground uppercase tracking-widest leading-none">සිංහලෙන් කියවන්න</span>
                                        </Link>
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        )}

                        {/* Search */}
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setSearchOpen(!searchOpen)}
                            className="hidden sm:flex rounded-full hover:bg-muted transition-all"
                        >
                            <Search className="h-4 w-4" />
                        </Button>

                        <ThemeToggle />

                        {/* Auth */}
                        {loading && !profile ? (
                            <div className="h-9 w-9 rounded-full bg-muted animate-pulse" />
                        ) : (user || profile) ? (
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button
                                        variant="ghost"
                                        className="h-9 w-9 rounded-full p-0 ring-2 ring-primary/20 hover:ring-primary transition-all overflow-hidden"
                                    >
                                        <Avatar className="h-9 w-9">
                                            <AvatarImage src={profile?.avatar_url || ""} />
                                            <AvatarFallback className="bg-primary/10 text-primary font-black">
                                                {profile?.full_name?.charAt(0) || "U"}
                                            </AvatarFallback>
                                        </Avatar>
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-64 p-2 rounded-2xl shadow-2xl border-border/50">
                                    <div className="flex items-center gap-3 p-3">
                                        <Avatar className="h-10 w-10">
                                            <AvatarImage src={profile?.avatar_url || ""} />
                                        </Avatar>
                                        <div className="flex flex-col">
                                            <p className="font-bold text-sm leading-none">{profile?.full_name}</p>
                                            <p className="text-[10px] text-muted-foreground truncate opacity-70">
                                                {profile?.email}
                                            </p>
                                        </div>
                                    </div>
                                    <DropdownMenuSeparator className="opacity-50" />
                                    <DropdownMenuItem asChild className="p-3 rounded-xl cursor-pointer">
                                        <Link href={`/${lang}/profile`}>
                                            <User className="h-4 w-4 mr-3 opacity-60" />
                                            <span className="font-bold text-sm">Profile Details</span>
                                        </Link>
                                    </DropdownMenuItem>
                                    {(profile?.role === "admin" || profile?.role === "content_manager") && (
                                        <DropdownMenuItem asChild className="p-3 rounded-xl cursor-pointer bg-primary/5 text-primary">
                                            <Link href="/admin">
                                                <LayoutDashboard className="h-4 w-4 mr-3" />
                                                <span className="font-bold text-sm">Admin Dashboard</span>
                                            </Link>
                                        </DropdownMenuItem>
                                    )}
                                    <DropdownMenuSeparator className="opacity-50" />
                                    <DropdownMenuItem
                                        onClick={signOut}
                                        className="p-3 rounded-xl cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive"
                                    >
                                        <LogOut className="h-4 w-4 mr-3 opacity-60" />
                                        <span className="font-bold text-sm">Sign Out</span>
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        ) : (
                            <Dialog>
                                <DialogTrigger asChild>
                                    <Button
                                        variant="ghost"
                                        className="h-9 w-9 rounded-full p-0 ring-2 ring-border hover:ring-primary transition-all overflow-hidden cursor-pointer"
                                        title="Sign In"
                                    >
                                        <Avatar className="h-9 w-9">
                                            <AvatarFallback className="bg-muted/40 text-muted-foreground flex items-center justify-center">
                                                <User className="h-4 w-4" />
                                            </AvatarFallback>
                                        </Avatar>
                                    </Button>
                                </DialogTrigger>
                                <DialogContent className="sm:max-w-[400px] p-6 rounded-2xl border border-border/50 shadow-2xl bg-card">
                                    <DialogHeader className="flex flex-col items-center text-center gap-4">
                                        <div className="relative h-12 w-12 flex items-center justify-center bg-primary/10 rounded-full text-primary">
                                            <User className="h-6 w-6" />
                                        </div>
                                        <div className="space-y-1">
                                            <DialogTitle className="text-xl font-bold tracking-tight">
                                                Sign in to ThishVerse
                                            </DialogTitle>
                                            <DialogDescription className="text-sm text-muted-foreground">
                                                Join the community to bookmark articles, write comments, and share insights.
                                            </DialogDescription>
                                        </div>
                                    </DialogHeader>
                                    <div className="mt-4 flex flex-col gap-2">
                                        <Button
                                            onClick={signInWithGoogle}
                                            className="w-full h-11 rounded-xl bg-primary text-primary-foreground font-semibold flex items-center justify-center gap-2 hover:opacity-90 shadow-none border-0 cursor-pointer"
                                        >
                                            <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24">
                                                <path d="M12.24 10.285V14.4h6.887c-.648 2.41-2.519 4.114-5.136 4.114-3.41 0-6.19-2.78-6.19-6.19s2.78-6.19 6.19-6.19c1.7 0 3.2.69 4.29 1.8l3.18-3.18C19.38 2.03 16.03 1 12.24 1c-6.08 0-11 4.92-11 11s4.92 11 11 11c5.78 0 10.7-4.11 11-10H12.24z"/>
                                            </svg>
                                            Sign In with Google
                                        </Button>
                                    </div>
                                </DialogContent>
                            </Dialog>
                        )}

                        {/* Mobile Menu Trigger */}
                        {mounted && (
                            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
                                <SheetTrigger asChild className="md:hidden">
                                    <Button variant="ghost" size="icon" className="rounded-full">
                                        <Menu className="h-5 w-5" />
                                    </Button>
                                </SheetTrigger>
                                <SheetContent side="right" className="w-[80%] sm:w-[320px] p-0 rounded-l-2xl overflow-hidden border-none shadow-xl">
                                    <div className="bg-background h-full flex flex-col p-6">
                                        <SheetHeader className="mb-6">
                                            <SheetTitle className="text-left flex items-center gap-2">
                                                <div className="relative h-7 w-7">
                                                    <img src="/images/logo.png?v=3" alt="Logo" className="h-full w-full object-contain" />
                                                </div>
                                                <span className="text-lg font-bold tracking-tight">
                                                    <span className="gradient-text">THISH</span>VERSE
                                                </span>
                                            </SheetTitle>
                                        </SheetHeader>

                                        {/* Mobile Language Selector */}
                                        {!isBlogPostPage && (
                                            <div className="grid grid-cols-2 gap-2 mb-6 p-1 bg-muted/40 rounded-xl">
                                                <Link href={pathname.replace(`/${lang}`, '/en') || '/en'} onClick={() => setMobileMenuOpen(false)} className={`flex flex-col items-center justify-center py-2.5 rounded-lg transition-all ${lang === 'en' ? 'bg-card shadow-xs text-primary ring-1 ring-primary/10' : 'text-muted-foreground opacity-60'}`}>
                                                    <span className="text-[11px] font-semibold">Global</span>
                                                </Link>
                                                <Link href={pathname.replace(`/${lang}`, '/si') || '/si'} onClick={() => setMobileMenuOpen(false)} className={`flex flex-col items-center justify-center py-2.5 rounded-lg transition-all ${lang === 'si' ? 'bg-card shadow-xs text-primary ring-1 ring-primary/10' : 'text-muted-foreground opacity-60'}`}>
                                                    <span className="text-[11px] font-semibold">සිංහලෙන්</span>
                                                </Link>
                                            </div>
                                        )}

                                        <nav className="flex flex-col gap-1">
                                            {navLinks.map((link) => {
                                                const isActive = pathname === link.href
                                                return (
                                                    <Link
                                                        key={link.href}
                                                        href={link.href}
                                                        onClick={() => setMobileMenuOpen(false)}
                                                        className={cn(
                                                            "px-4 py-2.5 rounded-xl text-sm font-semibold transition-all",
                                                            isActive
                                                                ? "bg-primary/10 text-primary"
                                                                : "text-muted-foreground hover:bg-muted"
                                                        )}
                                                    >
                                                        {link.label}
                                                    </Link>
                                                )
                                            })}
                                        </nav>

                                        <div className="mt-auto space-y-4">
                                            {!user && (
                                                <Button onClick={signInWithGoogle} className="w-full rounded-xl py-4 bg-primary text-primary-foreground font-semibold text-sm shadow-none">
                                                    Get Started
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                </SheetContent>
                            </Sheet>
                        )}
                    </div>
                </div>

                {/* Search Bar Mobile */}
                {searchOpen && (
                    <div className="pb-4 animate-in slide-in-from-top-2 duration-200">
                        <form action={`/${lang}/posts`} method="get" className="relative group">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                            <Input
                                name="search"
                                placeholder="Search the verse..."
                                className="pl-11 pr-11 rounded-2xl bg-muted/30 border-border/40 focus-visible:ring-primary h-12 text-base font-medium"
                                autoFocus
                            />
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => setSearchOpen(false)}
                                className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full"
                            >
                                <X className="h-4 w-4" />
                            </Button>
                        </form>
                    </div>
                )}
            </div>
        </header>
    )
}
