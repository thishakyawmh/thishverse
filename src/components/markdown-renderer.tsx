import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import rehypeSlug from "rehype-slug"
import rehypeHighlight from "rehype-highlight"
import rehypeRaw from "rehype-raw"
import Image from "next/image"
import { transformGoogleDriveUrl } from "@/lib/utils"

interface MarkdownRendererProps {
    content: string
}

export function MarkdownRenderer({ content }: MarkdownRendererProps) {
    const components = {
        img: ({ src, alt }: { src?: string; alt?: string }) => {
            if (!src || typeof src !== "string") return null
            const directUrl = transformGoogleDriveUrl(src)
            return (
                <span className="block my-6">
                    <Image
                        src={directUrl}
                        alt={alt || ""}
                        width={720}
                        height={400}
                        className="rounded-lg w-full h-auto"
                        style={{ margin: 0 }}
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 720px, 720px"
                    />
                    {alt && (
                        <span className="block text-center text-sm text-muted-foreground mt-2">
                            {alt}
                        </span>
                    )}
                </span>
            )
        },
        a: ({ href, children }: { href?: string; children?: React.ReactNode }) => (
            <a
                href={href}
                target={href?.startsWith("http") ? "_blank" : undefined}
                rel={href?.startsWith("http") ? "noopener noreferrer" : undefined}
            >
                {children}
            </a>
        ),
    }

    const rehypePlugins = [rehypeSlug, rehypeHighlight, rehypeRaw]

    return (
        <div className="prose dark:prose-invert max-w-none">
            <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={rehypePlugins}
                components={components}
            >
                {content}
            </ReactMarkdown>
        </div>
    )
}
