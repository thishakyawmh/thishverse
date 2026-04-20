import { MetadataRoute } from "next"
import { createClient } from "@/lib/supabase/server"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://techalphabet.com"
    const supabase = await createClient()

    // Get all published posts
    const { data: posts } = await supabase
        .from("posts")
        .select("slug, updated_at")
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

    // Static pages
    const staticPages = [
        { url: baseUrl, lastModified: new Date(), changeFrequency: "daily" as const, priority: 1 },
        { url: `${baseUrl}/posts`, lastModified: new Date(), changeFrequency: "daily" as const, priority: 0.9 },
        { url: `${baseUrl}/about`, lastModified: new Date(), changeFrequency: "monthly" as const, priority: 0.5 },
        { url: `${baseUrl}/contact`, lastModified: new Date(), changeFrequency: "monthly" as const, priority: 0.5 },
        { url: `${baseUrl}/privacy`, lastModified: new Date(), changeFrequency: "yearly" as const, priority: 0.3 },
        { url: `${baseUrl}/terms`, lastModified: new Date(), changeFrequency: "yearly" as const, priority: 0.3 },
    ]

    // Post pages
    const postPages = (posts || []).map((post) => ({
        url: `${baseUrl}/posts/${post.slug}`,
        lastModified: new Date(post.updated_at),
        changeFrequency: "weekly" as const,
        priority: 0.8,
    }))

    // Category pages
    const categoryPages = (categories || []).map((category) => ({
        url: `${baseUrl}/category/${category.slug}`,
        lastModified: new Date(),
        changeFrequency: "weekly" as const,
        priority: 0.6,
    }))

    // Tag pages
    const tagPages = (tags || []).map((tag) => ({
        url: `${baseUrl}/tag/${tag.slug}`,
        lastModified: new Date(),
        changeFrequency: "weekly" as const,
        priority: 0.5,
    }))

    return [...staticPages, ...postPages, ...categoryPages, ...tagPages]
}
