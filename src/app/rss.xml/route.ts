import { createClient } from "@/lib/supabase/server"
import { getSiteUrl } from "@/lib/site-url"

export async function GET() {
  const baseUrl = getSiteUrl()
  const siteName = process.env.NEXT_PUBLIC_SITE_NAME || "ThishVerse"
  const siteDescription = process.env.NEXT_PUBLIC_SITE_DESCRIPTION || "Stories, deep dives, and clear explainers across technology, science, business, culture, and more."

  const supabase = await createClient()

  const { data: posts } = await supabase
    .from("posts")
    .select(`
      title,
      slug,
      excerpt,
      published_at,
      language,
      author:profiles!posts_author_id_fkey(full_name)
    `)
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(20)

  const rssItems = (posts || [])
    .map((post) => {
      const pubDate = post.published_at ? new Date(post.published_at).toUTCString() : new Date().toUTCString()
      const authorData = post.author as unknown as { full_name: string } | null
      const author = authorData?.full_name || siteName
      const postLang = post.language || "en"
      const postLink = `${baseUrl}/${postLang}/posts/${encodeURIComponent(post.slug)}`

      return `
    <item>
      <title><![CDATA[${post.title}]]></title>
      <link>${postLink}</link>
      <guid isPermaLink="true">${postLink}</guid>
      <description><![CDATA[${post.excerpt || ""}]]></description>
      <pubDate>${pubDate}</pubDate>
      <author>${author}</author>
    </item>`
    })
    .join("")

  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${siteName}</title>
    <link>${baseUrl}</link>
    <description>${siteDescription}</description>
    <language>en</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${baseUrl}/rss.xml" rel="self" type="application/rss+xml"/>
    ${rssItems}
  </channel>
</rss>`

  return new Response(rss, {
    headers: {
      "Content-Type": "application/xml",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  })
}
