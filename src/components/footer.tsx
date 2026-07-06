"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Phone } from "lucide-react"

const WhatsAppIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg viewBox="0 0 24 24" fill="currentColor" className={props.className}>
        <path d="M12.012 2c-5.506 0-9.988 4.482-9.988 9.988 0 1.76.457 3.473 1.328 4.988l-1.352 4.938 5.053-1.326c1.464.799 3.111 1.22 4.802 1.22l.004-.001c5.506 0 9.987-4.482 9.987-9.989 0-2.67-1.04-5.18-2.928-7.069C17.18 3.04 14.67 2 12.012 2zm0 18.283c-1.492 0-2.955-.402-4.237-1.162l-.304-.18-3.151.826.84-3.072-.197-.314a8.232 8.232 0 0 1-1.262-4.394c0-4.544 3.696-8.24 8.246-8.24 2.2 0 4.269.858 5.824 2.414 1.554 1.556 2.41 3.626 2.41 5.827-.004 4.545-3.7 8.241-8.246 8.241z" />
    </svg>
)

const socialLinks = [
    { label: "Call", href: "tel:+94710506202", icon: Phone },
    { label: "WhatsApp", href: "https://wa.me/94710506202", isWhatsApp: true },
]

export function Footer() {
    const pathname = usePathname()
    const lang = pathname.split("/")[1] === "si" ? "si" : "en"
    const currentYear = new Date().getFullYear()

    return (
        <footer className="bg-card border-t py-6 sm:py-8 text-xs text-muted-foreground">
            <div className="container mx-auto px-6 md:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
                {/* Brand & Copyright */}
                <div className="flex flex-col sm:flex-row items-center gap-4">
                    <Link href={`/${lang}`} className="flex items-center gap-2 group">
                        <div className="relative h-6 w-6">
                            <img
                                src="/images/logo.png?v=3"
                                alt="ThishVerse Logo"
                                className="h-full w-full object-contain"
                            />
                        </div>
                        <span className="text-base font-bold tracking-tight" style={{ fontFamily: 'var(--font-poppins), sans-serif' }}>
                            <span className="gradient-text">THISH</span>
                            <span className="text-foreground">VERSE</span>
                        </span>
                    </Link>
                    <span className="hidden sm:inline text-muted-foreground/30">|</span>
                    <p>© {currentYear} ThishVerse. All rights reserved.</p>
                </div>

                {/* Quick Navigation Links */}
                <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
                    <Link href={`/${lang}/privacy`} className="hover:text-primary transition-colors">
                        Privacy
                    </Link>
                    <Link href={`/${lang}/terms`} className="hover:text-primary transition-colors">
                        Terms
                    </Link>
                </div>

                {/* Socials & Developer Link */}
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                        {socialLinks.map((social) => (
                            <a
                                key={social.label}
                                href={social.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="h-7 w-7 rounded-lg bg-muted flex items-center justify-center hover:bg-primary/10 hover:text-primary transition-all duration-200"
                                aria-label={social.label}
                            >
                                {social.isWhatsApp ? (
                                    <WhatsAppIcon className="h-3.5 w-3.5" />
                                ) : (
                                    social.icon && <social.icon className="h-3.5 w-3.5" />
                                )}
                            </a>
                        ))}
                    </div>
                    <span className="text-muted-foreground/30">|</span>
                    <span className="flex items-center gap-1 font-medium">
                        By{" "}
                        <a
                            href="https://www.thishakya.com"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-primary transition-colors underline decoration-primary/30 hover:decoration-primary underline-offset-4"
                        >
                            Thish
                        </a>
                    </span>
                </div>
            </div>
        </footer>
    )
}
