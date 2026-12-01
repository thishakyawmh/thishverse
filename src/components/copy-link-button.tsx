"use client"

import { useState, useCallback } from "react"
import { Button } from "@/components/ui/button"
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip"
import { Link2, Check } from "lucide-react"
import { cn } from "@/lib/utils"

interface CopyLinkButtonProps {
    postId: string
    slug?: string
    lang?: string
    variant?: "default" | "ghost" | "outline" | "icon"
    className?: string
}

export function CopyLinkButton({ postId, slug, lang, variant = "ghost", className }: CopyLinkButtonProps) {
    const [copied, setCopied] = useState(false)

    const handleCopy = useCallback(async (e: React.MouseEvent) => {
        e.preventDefault()
        e.stopPropagation()

        // Build the shareable URL: prefer canonical slug URL, fallback to ID route
        const shareUrl = slug && lang
            ? `${window.location.origin}/${lang}/posts/${encodeURIComponent(slug)}`
            : `${window.location.origin}/posts/id/${postId}`

        try {
            await navigator.clipboard.writeText(shareUrl)
            setCopied(true)
            setTimeout(() => setCopied(false), 2000)
        } catch {
            // Fallback for browsers that don't support clipboard API
            const textArea = document.createElement("textarea")
            textArea.value = shareUrl
            textArea.style.position = "fixed"
            textArea.style.opacity = "0"
            document.body.appendChild(textArea)
            textArea.select()
            document.execCommand("copy")
            document.body.removeChild(textArea)
            setCopied(true)
            setTimeout(() => setCopied(false), 2000)
        }
    }, [postId])

    if (variant === "icon") {
        return (
            <TooltipProvider>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={handleCopy}
                            className={cn(
                                "h-8 w-8 rounded-full transition-all",
                                copied && "text-green-500",
                                className
                            )}
                            aria-label="Copy link"
                        >
                            {copied ? (
                                <Check className="h-4 w-4" />
                            ) : (
                                <Link2 className="h-4 w-4" />
                            )}
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                        <p>{copied ? "Copied!" : "Copy link"}</p>
                    </TooltipContent>
                </Tooltip>
            </TooltipProvider>
        )
    }

    return (
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>
                    <Button
                        variant={variant === "default" ? "default" : variant}
                        size="sm"
                        onClick={handleCopy}
                        className={cn(
                            "rounded-full gap-2 transition-all",
                            copied && "text-green-500 border-green-500/30",
                            className
                        )}
                        aria-label="Copy link"
                    >
                        {copied ? (
                            <>
                                <Check className="h-3.5 w-3.5" />
                                <span className="text-xs">Copied!</span>
                            </>
                        ) : (
                            <>
                                <Link2 className="h-3.5 w-3.5" />
                                <span className="text-xs">Copy Link</span>
                            </>
                        )}
                    </Button>
                </TooltipTrigger>
                <TooltipContent>
                    <p>{copied ? "Link copied to clipboard!" : "Copy shareable link"}</p>
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
    )
}
