import { MetadataRoute } from "next"
import { createClient } from "@/lib/supabase/server"
import { getSiteUrl } from "@/lib/site-url"
import { SUPPORTED_LANGUAGES } from "@/lib/language"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const baseUrl = getSiteUrl()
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

    const langs = [...SUPPORTED_LANGUAGES]

    // Static pages in both languages with multilingual alternates
    const staticPages: MetadataRoute.Sitemap = [
        // Root redirect canonical alternates
        ...langs.map((lang) => ({
            url: `${baseUrl}/${lang}`,
            lastModified: new Date(),
            changeFrequency: "daily" as const,
            priority: 1.0,
            alternates: {
                languages: {
                    en: `${baseUrl}/en`,
                    si: `${baseUrl}/si`,
                },
            },
        })),
        ...langs.map((lang) => ({
            url: `${baseUrl}/${lang}/posts`,
            lastModified: new Date(),
            changeFrequency: "daily" as const,
            priority: 0.9,
            alternates: {
                languages: {
                    en: `${baseUrl}/en/posts`,
                    si: `${baseUrl}/si/posts`,
                },
            },
        })),
        ...langs.map((lang) => ({
            url: `${baseUrl}/${lang}/about`,
            lastModified: new Date(),
            changeFrequency: "monthly" as const,
            priority: 0.5,
            alternates: {
                languages: {
                    en: `${baseUrl}/en/about`,
                    si: `${baseUrl}/si/about`,
                },
            },
        })),
        ...langs.map((lang) => ({
            url: `${baseUrl}/${lang}/contact`,
            lastModified: new Date(),
            changeFrequency: "monthly" as const,
            priority: 0.5,
            alternates: {
                languages: {
                    en: `${baseUrl}/en/contact`,
                    si: `${baseUrl}/si/contact`,
                },
            },
        })),
        ...langs.map((lang) => ({
            url: `${baseUrl}/${lang}/privacy`,
            lastModified: new Date(),
            changeFrequency: "yearly" as const,
            priority: 0.3,
            alternates: {
                languages: {
                    en: `${baseUrl}/en/privacy`,
                    si: `${baseUrl}/si/privacy`,
                },
            },
        })),
        ...langs.map((lang) => ({
            url: `${baseUrl}/${lang}/terms`,
            lastModified: new Date(),
            changeFrequency: "yearly" as const,
            priority: 0.3,
            alternates: {
                languages: {
                    en: `${baseUrl}/en/terms`,
                    si: `${baseUrl}/si/terms`,
                },
            },
        })),
    ]

    // Post pages with correct post language prefix
    const postPages: MetadataRoute.Sitemap = (posts || [])
        .filter((post) => Boolean(post.slug))
        .map((post) => ({
            url: `${baseUrl}/${post.language || "en"}/posts/${encodeURIComponent(post.slug)}`,
            lastModified: post.updated_at ? new Date(post.updated_at) : new Date(),
            changeFrequency: "weekly" as const,
            priority: 0.8,
        }))

    // Category pages in both languages with alternates
    const categoryPages: MetadataRoute.Sitemap = (categories || [])
        .filter((category) => Boolean(category.slug))
        .flatMap((category) =>
            langs.map((lang) => ({
                url: `${baseUrl}/${lang}/category/${category.slug}`,
                lastModified: new Date(),
                changeFrequency: "weekly" as const,
                priority: 0.6,
                alternates: {
                    languages: {
                        en: `${baseUrl}/en/category/${category.slug}`,
                        si: `${baseUrl}/si/category/${category.slug}`,
                    },
                },
            }))
        )

    // Tag pages in both languages with alternates
    const tagPages: MetadataRoute.Sitemap = (tags || [])
        .filter((tag) => Boolean(tag.slug))
        .flatMap((tag) =>
            langs.map((lang) => ({
                url: `${baseUrl}/${lang}/tag/${tag.slug}`,
                lastModified: new Date(),
                changeFrequency: "weekly" as const,
                priority: 0.5,
                alternates: {
                    languages: {
                        en: `${baseUrl}/en/tag/${tag.slug}`,
                        si: `${baseUrl}/si/tag/${tag.slug}`,
                    },
                },
            }))
        )

    return [...staticPages, ...postPages, ...categoryPages, ...tagPages]
}
