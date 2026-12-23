import { getLlmsData, getLlmsPostUrl, LLMS_TEXT_HEADERS, type LlmsPost } from "@/lib/llms"

export const revalidate = 3600

function formatArticleList(posts: LlmsPost[], baseUrl: string): string {
    if (posts.length === 0) return "- No published articles yet."

    return posts
        .map((post) => {
            const url = getLlmsPostUrl(baseUrl, post)
            const summary = post.excerpt ? `: ${post.excerpt.replace(/\s+/g, " ").trim()}` : ""
            const meta = [post.categoryName, post.published_at ? post.published_at.slice(0, 10) : null]
                .filter(Boolean)
                .join(" · ")
            return `- [${post.title}](${url})${meta ? ` (${meta})` : ""}${summary}`
        })
        .join("\n")
}

export async function GET() {
    const { baseUrl, categories, posts } = await getLlmsData()

    const enPosts = posts.filter((p) => p.language === "en")
    const siPosts = posts.filter((p) => p.language === "si")

    const categoryLines =
        categories.length > 0
            ? categories
                  .map(
                      (c) =>
                          `- **${c.name}** — EN: ${baseUrl}/en/category/${c.slug} | SI: ${baseUrl}/si/category/${c.slug}${
                              c.description ? ` — ${c.description}` : ""
                          }`
                  )
                  .join("\n")
            : "- No categories configured."

    const content = `# ThishVerse

> Exploring the world beyond the obvious — bilingual knowledge publication decoding complex ideas across technology, science, business, mind & productivity, history, media & culture, health, and global society in English (/en) and Sinhala (/si).

- Website: ${baseUrl}
- Contact: info@thishverse.com
- Full Markdown Corpus: ${baseUrl}/llms-full.txt
- RSS Feed: ${baseUrl}/rss.xml
- Sitemap: ${baseUrl}/sitemap.xml

## Core Pages

- [Home (Global / English)](${baseUrl}/en): Main English homepage featuring curated spotlight articles and topic categories.
- [Home (Sri Lankan / Sinhala)](${baseUrl}/si): Main Sinhala homepage featuring bilingual stories for the Sri Lankan community.
- [All Articles (English)](${baseUrl}/en/posts): Searchable and filterable archive of English articles (?q=search).
- [All Articles (Sinhala)](${baseUrl}/si/posts): Searchable and filterable archive of Sinhala articles (?q=search).
- [About ThishVerse](${baseUrl}/en/about): Editorial mission, bilingual scope, and covered subjects.
- [Contact](${baseUrl}/en/contact): Editorial contact channels.

## Categories

${categoryLines}

## Published Articles (English)

${formatArticleList(enPosts, baseUrl)}

## Published Articles (Sinhala)

${formatArticleList(siPosts, baseUrl)}
`

    return new Response(content, { headers: LLMS_TEXT_HEADERS })
}

