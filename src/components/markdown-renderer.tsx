import ReactMarkdown, { type Components } from "react-markdown"
import remarkGfm from "remark-gfm"
import rehypeSlug from "rehype-slug"
import rehypeHighlight from "rehype-highlight"
import rehypeRaw from "rehype-raw"
import Image from "next/image"
import { transformGoogleDriveUrl } from "@/lib/utils"

interface MarkdownRendererProps {
    content: string
}

/**
 * Prepares mixed TipTap HTML + Markdown content for ReactMarkdown:
 * - Isolates `<pre>...</pre>` onto blank-line boundaries so CommonMark treats them
 *   as Type 1 HTML blocks instead of splitting on internal `\n\n` blank lines.
 * - Removes empty `<p></p>` / `<p><br></p>` spacer tags outside `<pre>` blocks.
 */
function normalizePostContent(raw: string): string {
    const parts = raw.split(/(<pre(?:\s[^>]*)?>[\s\S]*?<\/pre>|```[\s\S]*?```)/gi)

    return parts
        .map((part) => {
            if (!part) return ""

            if (/^<pre(?:\s|>)/i.test(part)) {
                return `\n\n${part}\n\n`
            }

            if (part.startsWith("```")) {
                return part
            }

            return part.replace(/<p>(?:\s|&nbsp;|<br\s*\/?>)*<\/p>/gi, "")
        })
        .join("")
        .replace(/\n{3,}/g, "\n\n")
}

export function MarkdownRenderer({ content }: MarkdownRendererProps) {
    const normalizedContent = normalizePostContent(content)

    const components: Components = {
        img: ({ src, alt }) => {
            if (!src || typeof src !== "string") return null
            const directUrl = transformGoogleDriveUrl(src)
            return (
                <span className="block my-6 w-full">
                    <Image
                        src={directUrl}
                        alt={alt || ""}
                        width={896}
                        height={504}
                        className="rounded-lg w-full h-auto max-h-[540px] object-contain"
                        style={{ margin: 0 }}
                        sizes="(max-width: 1024px) 100vw, 896px"
                    />
                    {alt && (
                        <span className="block text-center text-sm text-muted-foreground mt-2">
                            {alt}
                        </span>
                    )}
                </span>
            )
        },
        a: ({ href, children }) => (
            <a
                href={href}
                target={href?.startsWith("http") ? "_blank" : undefined}
                rel={href?.startsWith("http") ? "noopener noreferrer" : undefined}
            >
                {children}
            </a>
        ),
        table: ({ children }) => (
            <div className="my-6 w-full overflow-x-auto">
                <table className="!my-0">{children}</table>
            </div>
        ),
    }

    return (
        <div className="prose dark:prose-invert max-w-none">
            <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeRaw, rehypeSlug, [rehypeHighlight, { detect: true }]]}
                components={components}
            >
                {normalizedContent}
            </ReactMarkdown>
        </div>
    )
}
