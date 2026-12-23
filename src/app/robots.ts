import { MetadataRoute } from "next"
import { getSiteUrl } from "@/lib/site-url"

const PRIVATE_PATHS = ["/admin/", "/auth/", "/api/", "/mcp/"]

// Explicitly permit major search and Generative AI retrieval/citation bots on public content
const CRAWLER_USER_AGENTS = [
    "*",
    "GPTBot",
    "OAI-SearchBot",
    "ChatGPT-User",
    "PerplexityBot",
    "Perplexity-User",
    "Google-Extended",
    "ClaudeBot",
    "Claude-SearchBot",
    "Claude-User",
    "anthropic-ai",
    "Applebot-Extended",
]

export default function robots(): MetadataRoute.Robots {
    const baseUrl = getSiteUrl()

    return {
        rules: CRAWLER_USER_AGENTS.map((userAgent) => ({
            userAgent,
            allow: "/",
            disallow: PRIVATE_PATHS,
        })),
        sitemap: `${baseUrl}/sitemap.xml`,
    }
}
