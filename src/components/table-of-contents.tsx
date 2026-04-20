"use client"

import { useEffect, useState, useMemo } from "react"
import { cn } from "@/lib/utils"
import { Card, CardContent } from "@/components/ui/card"

interface TableOfContentsItem {
    id: string
    text: string
    level: number
}

interface TableOfContentsProps {
    content: string
}

export function TableOfContents({ content }: TableOfContentsProps) {
    const [activeId, setActiveId] = useState<string>("")

    const headings = useMemo(() => {
        const matches: TableOfContentsItem[] = []
        
        // 1. Check for Markdown headings (##, ###)
        const mdRegex = /^(#{2,4})\s+(.+)$/gm
        let match
        while ((match = mdRegex.exec(content || "")) !== null) {
            const level = match[1].length
            const text = match[2].trim().replace(/<[^>]*>/g, "")
            const id = text
                .toLowerCase()
                .replace(/[^\w\s-]/g, "")
                .replace(/\s+/g, "-")

            matches.push({ id, text, level })
        }

        // 2. Check for HTML headings (<h2>, <h3>) - common from TipTap editor
        if (matches.length === 0 && content) {
            const htmlRegex = /<(h[2-4])(?:\s+id="([^"]*)")?>\s*(.*?)\s*<\/h[2-4]>/gi
            while ((match = htmlRegex.exec(content)) !== null) {
                const level = parseInt(match[1].substring(1))
                const text = match[3].replace(/<[^>]*>/g, "").trim()
                const id = match[2] || text
                    .toLowerCase()
                    .replace(/[^\w\s-]/g, "")
                    .replace(/\s+/g, "-")

                matches.push({ id, text, level })
            }
        }

        return matches
    }, [content])

    useEffect(() => {
        if (headings.length === 0) return

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        setActiveId(entry.target.id)
                    }
                })
            },
            { rootMargin: "-80px 0px -80% 0px" }
        )

        headings.forEach(({ id }) => {
            const element = document.getElementById(id)
            if (element) observer.observe(element)
        })

        return () => observer.disconnect()
    }, [headings])

    if (headings.length === 0) return null

    return (
        <Card className="border-border bg-card shadow-sm overflow-hidden sticky top-24">
            <CardContent className="p-4">
                <nav className="space-y-1">
                    <p className="font-semibold text-sm mb-3 text-foreground">On this page</p>
                    <div className="max-h-[calc(100vh-250px)] overflow-y-auto pr-1">
                        {headings.map((heading) => (
                            <a
                                key={heading.id}
                                href={`#${heading.id}`}
                                className={cn(
                                    "block text-sm py-1 transition-colors hover:text-foreground line-clamp-2",
                                    heading.level === 3 && "pl-3",
                                    heading.level === 4 && "pl-6",
                                    activeId === heading.id
                                        ? "text-primary font-medium border-l-2 border-primary pl-2 ml-[-8px]"
                                        : "text-muted-foreground"
                                )}
                                onClick={(e) => {
                                    e.preventDefault()
                                    const element = document.getElementById(heading.id)
                                    if (element) {
                                        const offset = 100
                                        const bodyRect = document.body.getBoundingClientRect().top
                                        const elementRect = element.getBoundingClientRect().top
                                        const elementPosition = elementRect - bodyRect
                                        const offsetPosition = elementPosition - offset

                                        window.scrollTo({
                                            top: offsetPosition,
                                            behavior: "smooth"
                                        })
                                        history.pushState(null, "", `#${heading.id}`)
                                    }
                                }}
                            >
                                {heading.text}
                            </a>
                        ))}
                    </div>
                </nav>
            </CardContent>
        </Card>
    )
}
