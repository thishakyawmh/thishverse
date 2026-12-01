import { notFound } from "next/navigation"
import { PostCard } from "@/components/post-card"
import { createClient } from "@/lib/supabase/server"
import { getSlugCandidates } from "@/lib/utils"
import type { Metadata } from "next"
export const revalidate = 3600 // Revalidate at most once per hour

interface TagPageProps {
    params: Promise<{ slug: string; lang: string }>
}

async function getTag(slug: string) {
    const supabase = await createClient()
    const candidates = getSlugCandidates(slug)
    const { data } = await supabase
        .from("tags")
        .select("*")
        .in("slug", candidates)
        .limit(1)

    return data?.[0] || null
}

async function getPostsByTag(tagId: string, lang: string) {
    const supabase = await createClient()

    const { data } = await supabase
        .from("post_tags")
        .select(`
      post:posts!inner(
        *,
        author:profiles!posts_author_id_fkey(id, full_name, avatar_url),
        categories:post_categories(category:categories(*))
      )
    `)
        .eq("tag_id", tagId)
        .eq("post.status", "published")
        .eq("post.language", lang)
        .order("post(published_at)", { ascending: false })

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (data || []).map((item: any) => ({
        ...item.post,
        author: item.post.author,
        categories: item.post.categories?.map((pc: { category: unknown }) => pc.category) || [],
    }))
}

export async function generateMetadata({ params }: TagPageProps): Promise<Metadata> {
    const { slug, lang } = await params
    const tag = await getTag(slug)

    if (!tag) {
        return { title: "Tag Not Found" }
    }

    const currentLang = lang || "en"
    const path = `/${currentLang}/tag/${tag.slug}`

    return {
        title: `Posts tagged "${tag.name}"`,
        description: `Browse all articles tagged with ${tag.name}`,
        alternates: {
            canonical: path,
            languages: {
                en: `/en/tag/${tag.slug}`,
                si: `/si/tag/${tag.slug}`,
                "x-default": `/en/tag/${tag.slug}`,
            },
        },
        openGraph: {
            title: `Posts tagged "${tag.name}" | ThishVerse`,
            description: `Browse all articles tagged with ${tag.name}`,
            url: path,
            locale: currentLang === "si" ? "si_LK" : "en_US",
        },
    }
}

export default async function TagPage({ params }: TagPageProps) {
    const { slug, lang } = await params
    const tag = await getTag(slug)

    if (!tag) {
        notFound()
    }

    const posts = await getPostsByTag(tag.id, lang)

    return (
        <div className="container mx-auto px-6 md:px-8 py-8 sm:py-12">
            <div className="mb-10">
                <p className="text-muted-foreground mb-2">Posts tagged</p>
                <h1 className="text-3xl md:text-4xl font-bold">#{tag.name}</h1>
            </div>

            {posts.length > 0 ? (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {posts.map((post) => (
                        <PostCard key={post.id} post={post} lang={lang} />
                    ))}
                </div>
            ) : (
                <div className="text-center py-12">
                    <p className="text-muted-foreground text-lg">
                        No articles with this tag yet.
                    </p>
                </div>
            )}
        </div>
    )
}
