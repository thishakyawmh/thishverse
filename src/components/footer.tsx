"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import Image from "next/image"
import { Heart, Phone, Facebook, Youtube, Send, Globe } from "lucide-react"

const navLinks = [
    { label: "Home", href: "/" },
    { label: "Blog", href: "/posts" },
    { label: "About", href: "/about" },
    { label: "Contact", href: "/contact" },
]

const socialLinks = [
    { label: "WhatsApp", href: "https://wa.me/yourphonenumber", icon: Phone },
    { label: "Telegram", href: "https://t.me/yourusername", icon: Send },
    { label: "Facebook", href: "https://facebook.com/yourpage", icon: Facebook },
    { label: "YouTube", href: "https://youtube.com/@yourchannel", icon: Youtube },
]

export function Footer() {
    const pathname = usePathname()
    const lang = pathname.split("/")[1] === "si" ? "si" : "en"
    const currentYear = new Date().getFullYear()

    const localizedNavLinks = navLinks.map(l => ({ ...l, href: `/${lang}${l.href === "/" ? "" : l.href}` }))

    return (
        <footer className="relative bg-card border-t">
            {/* Decorative gradient line */}
            <div className="absolute top-0 left-0 right-0 h-px bg-linear-to-r from-transparent via-primary/50 to-transparent" />

            <div className="container mx-auto px-6 md:px-8 py-10 sm:py-12">
                {/* Main Footer Content */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12 mb-8">
                    {/* Brand */}
                    <div className="flex flex-col items-center md:items-start gap-4">
                        <Link href={`/${lang}`} className="flex items-center gap-2.5 group">
                            <div className="relative h-10 w-10 flex items-center justify-center transition-transform group-hover:scale-110">
                                <Image 
                                    src="/images/logo.png" 
                                    alt="ThishVerse Logo" 
                                    fill 
                                    sizes="40px"
                                    className="object-contain"
                                />
                            </div>
                            <span className="text-lg sm:text-xl font-black tracking-tighter" style={{ fontFamily: 'var(--font-poppins), sans-serif' }}>
                                <span className="gradient-text uppercase">Thish</span>
                                <span className="uppercase">Verse</span>
                            </span>
                        </Link>
                        <p className="text-sm text-muted-foreground text-center md:text-left max-w-xs leading-relaxed font-medium">
                            Empowering the community through shared technology knowledge, expert deep dives, and tutorials.
                        </p>

                        {/* Language Sections */}
                        <div className="flex gap-2 mt-1">
                            <span className="lang-badge lang-badge-en">
                                <Globe className="h-3 w-3" />
                                🌍 English
                            </span>
                            <span className="lang-badge lang-badge-si">
                                🇱🇰 සිංහල
                            </span>
                        </div>
                    </div>

                    {/* Navigation */}
                    <div className="flex flex-col items-center md:items-start gap-3">
                        <h4 className="text-xs sm:text-sm font-semibold text-foreground uppercase tracking-wider">Navigate</h4>
                        <nav className="flex flex-col items-center md:items-start gap-2">
                            {localizedNavLinks.map((link) => (
                                <Link
                                    key={link.label}
                                    href={link.href}
                                    className="text-[13px] sm:text-sm text-muted-foreground hover:text-primary transition-colors link-underline"
                                >
                                    {link.label}
                                </Link>
                            ))}
                        </nav>
                    </div>

                    {/* Social & Connect */}
                    <div className="flex flex-col items-center md:items-start gap-3">
                        <h4 className="text-xs sm:text-sm font-semibold text-foreground uppercase tracking-wider">Connect</h4>
                        <div className="flex items-center gap-2.5">
                            {socialLinks.map((social) => (
                                <a
                                    key={social.label}
                                    href={social.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="h-9 w-9 rounded-xl bg-muted flex items-center justify-center hover:bg-primary/10 hover:text-primary transition-all duration-200 hover:-translate-y-0.5"
                                    aria-label={social.label}
                                >
                                    <social.icon className="h-4 w-4" />
                                </a>
                            ))}
                        </div>
                        <p className="text-xs text-muted-foreground mt-2 font-medium">
                            Follow us for the latest updates
                        </p>
                    </div>
                </div>

                {/* Divider */}
                <div className="h-px bg-linear-to-r from-transparent via-border to-transparent" />

                {/* Bottom Bar */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-6 text-xs text-muted-foreground">
                    <p>© {currentYear} ThishVerse. All rights reserved.</p>
                    <div className="flex flex-wrap items-center justify-center gap-4">
                        <Link href={`/${lang}/privacy`} className="hover:text-primary transition-colors">
                            Privacy
                        </Link>
                        <Link href={`/${lang}/terms`} className="hover:text-primary transition-colors">
                            Terms
                        </Link>
                        <span className="flex items-center gap-1">
                            Made with <Heart className="h-3 w-3 text-primary fill-primary" /> in Sri Lanka
                        </span>
                    </div>
                </div>
            </div>
        </footer>
    )
}
