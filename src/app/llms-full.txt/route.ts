import { getLlmsData, getLlmsPostUrl, LLMS_TEXT_HEADERS } from "@/lib/llms"

export const revalidate = 3600

export async function GET() {
    const { baseUrl, posts } = await getLlmsData()

    const header = `# ThishVerse — Full Published Article Corpus

> Bilingual knowledge publication (English & Sinhala) — ${baseUrl}
> Index: ${baseUrl}/llms.txt | Sitemap: ${baseUrl}/sitemap.xml | RSS: ${baseUrl}/rss.xml
> Total published articles: ${posts.length}
`

    const body = posts
        .map((post) => {
            const url = getLlmsPostUrl(baseUrl, post)
            const lines = [
                `## ${post.title}`,
                `- URL: ${url}`,
                `- Language: ${post.language === "si" ? "si-LK (Sinhala)" : "en (English)"}`,
                post.categoryName ? `- Category: ${post.categoryName}` : null,
                `- Author: ${post.authorName}`,
                post.published_at ? `- Published: ${post.published_at.slice(0, 10)}` : null,
                post.updated_at ? `- Updated: ${post.updated_at.slice(0, 10)}` : null,
                post.excerpt ? `- Summary: ${post.excerpt.replace(/\s+/g, " ").trim()}` : null,
                "",
                post.content.trim(),
            ].filter((line): line is string => line !== null)

            return lines.join("\n")
        })
        .join("\n\n---\n\n")

    const output = body ? `${header}\n---\n\n${body}\n` : `${header}\nNo published articles available.\n`

    return new Response(output, { headers: LLMS_TEXT_HEADERS })
}

