import { MetadataRoute } from "next"
import { createClient } from "@/lib/supabase/server"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://techalphabet.com"
    const supabase = await createClient()

    // Get all published posts
    const { data: posts } = await supabase
        .from("posts")
        .select("slug, language, updated_at")
        .eq("status", "published")
        .order("published_at", { ascending: false })

    // Get all categories
    const { data: categories } = await supabase
        .from("categories")
        .select("slug")

    // Get all tags
    const { data: tags } = await supabase
        .from("tags")
        .select("slug")

    const langs = ["en", "si"]

    // Static pages in both languages
    const staticPages = langs.flatMap((lang) => [
        { url: `${baseUrl}/${lang}`, lastModified: new Date(), changeFrequency: "daily" as const, priority: 1 },
        { url: `${baseUrl}/${lang}/posts`, lastModified: new Date(), changeFrequency: "daily" as const, priority: 0.9 },
        { url: `${baseUrl}/${lang}/about`, lastModified: new Date(), changeFrequency: "monthly" as const, priority: 0.5 },
        { url: `${baseUrl}/${lang}/contact`, lastModified: new Date(), changeFrequency: "monthly" as const, priority: 0.5 },
        { url: `${baseUrl}/${lang}/privacy`, lastModified: new Date(), changeFrequency: "yearly" as const, priority: 0.3 },
        { url: `${baseUrl}/${lang}/terms`, lastModified: new Date(), changeFrequency: "yearly" as const, priority: 0.3 },
    ])

    // Post pages with correct post language prefix
    const postPages = (posts || []).map((post) => ({
        url: `${baseUrl}/${post.language || "en"}/posts/${post.slug}`,
        lastModified: new Date(post.updated_at),
        changeFrequency: "weekly" as const,
        priority: 0.8,
    }))

    // Category pages in both languages
    const categoryPages = (categories || []).flatMap((category) =>
        langs.map((lang) => ({
            url: `${baseUrl}/${lang}/category/${category.slug}`,
            lastModified: new Date(),
            changeFrequency: "weekly" as const,
            priority: 0.6,
        }))
    )

    // Tag pages in both languages
    const tagPages = (tags || []).flatMap((tag) =>
        langs.map((lang) => ({
            url: `${baseUrl}/${lang}/tag/${tag.slug}`,
            lastModified: new Date(),
            changeFrequency: "weekly" as const,
            priority: 0.5,
        }))
    )

    return [...staticPages, ...postPages, ...categoryPages, ...tagPages]
}
