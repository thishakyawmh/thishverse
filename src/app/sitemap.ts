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
        .select("slug, language, updated_at, post_categories(category:categories(slug)), post_tags(tag:tags(slug))")
        .eq("status", "published")
        .order("published_at", { ascending: false })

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

    type PublishedPost = NonNullable<typeof posts>[number] & {
        post_categories?: { category: { slug: string } | null }[] | null
        post_tags?: { tag: { slug: string } | null }[] | null
    }
    const publishedPosts = (posts || []) as PublishedPost[]
    const postPages: MetadataRoute.Sitemap = publishedPosts
        .filter((post) => Boolean(post.slug) && langs.includes(post.language as typeof langs[number]))
        .map((post) => {
            const translated = publishedPosts.find((candidate) => candidate.language !== post.language && candidate.slug === post.slug)
            const languageAlternates: Record<string, string> = {}
            if (translated) {
                languageAlternates[post.language] = `${baseUrl}/${post.language}/posts/${encodeURIComponent(post.slug)}`
                languageAlternates[translated.language] = `${baseUrl}/${translated.language}/posts/${encodeURIComponent(translated.slug)}`
            }
            return {
                url: `${baseUrl}/${post.language}/posts/${encodeURIComponent(post.slug)}`,
                lastModified: post.updated_at ? new Date(post.updated_at) : new Date(),
                changeFrequency: "weekly" as const,
                priority: 0.8,
                ...(translated ? { alternates: { languages: languageAlternates } } : {}),
            }
        })

    const categoryLanguagePairs = new Set<string>()
    const tagLanguagePairs = new Set<string>()
    for (const post of publishedPosts) {
        if (!langs.includes(post.language as typeof langs[number])) continue
        for (const item of post.post_categories || []) if (item.category?.slug) categoryLanguagePairs.add(`${post.language}:${item.category.slug}`)
        for (const item of post.post_tags || []) if (item.tag?.slug) tagLanguagePairs.add(`${post.language}:${item.tag.slug}`)
    }
    const categoryPages: MetadataRoute.Sitemap = [...categoryLanguagePairs].map((key) => {
        const [lang, slug] = key.split(":")
        return { url: `${baseUrl}/${lang}/category/${encodeURIComponent(slug)}`, changeFrequency: "weekly", priority: 0.6 }
    })
    const tagPages: MetadataRoute.Sitemap = [...tagLanguagePairs].map((key) => {
        const [lang, slug] = key.split(":")
        return { url: `${baseUrl}/${lang}/tag/${encodeURIComponent(slug)}`, changeFrequency: "weekly", priority: 0.5 }
    })

    return [...staticPages, ...postPages, ...categoryPages, ...tagPages]
}
