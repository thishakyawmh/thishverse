import { notFound } from "next/navigation"
import { PostCard } from "@/components/post-card"
import { createClient } from "@/lib/supabase/server"
import { getSlugCandidates } from "@/lib/utils"
import type { Metadata } from "next"
export const revalidate = 3600 // Revalidate at most once per hour

interface CategoryPageProps {
    params: Promise<{ slug: string; lang: string }>
}

async function getCategory(slug: string) {
    const supabase = await createClient()
    const candidates = getSlugCandidates(slug)
    const { data } = await supabase
        .from("categories")
        .select("*")
        .in("slug", candidates)
        .limit(1)

    return data?.[0] || null
}

async function getPostsByCategory(categoryId: string, lang: string) {
    const supabase = await createClient()

    const { data } = await supabase
        .from("post_categories")
        .select(`
      post:posts!inner(
        *,
        author:profiles!posts_author_id_fkey(id, full_name, avatar_url),
        categories:post_categories(category:categories(*))
      )
    `)
        .eq("category_id", categoryId)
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

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
    const { slug, lang } = await params
    const category = await getCategory(slug)

    if (!category) {
        return { title: "Category Not Found" }
    }

    const currentLang = lang || "en"
    const path = `/${currentLang}/category/${category.slug}`

    return {
        title: category.name,
        description: category.description || `Browse all articles in ${category.name}`,
        alternates: {
            canonical: path,
            languages: {
                en: `/en/category/${category.slug}`,
                si: `/si/category/${category.slug}`,
                "x-default": `/en/category/${category.slug}`,
            },
        },
        openGraph: {
            title: `${category.name} | ThishVerse`,
            description: category.description || `Browse all articles in ${category.name}`,
            url: path,
            locale: currentLang === "si" ? "si_LK" : "en_US",
        },
    }
}

export default async function CategoryPage({ params }: CategoryPageProps) {
    const { slug, lang } = await params
    const category = await getCategory(slug)

    if (!category) {
        notFound()
    }

    const posts = await getPostsByCategory(category.id, lang)

    return (
        <div className="container mx-auto px-6 md:px-8 py-12">
            <div className="mb-10">
                <h1 className="text-3xl md:text-4xl font-bold mb-3">{category.name}</h1>
                {category.description && (
                    <p className="text-muted-foreground text-lg">{category.description}</p>
                )}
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
                        No articles in this category yet.
                    </p>
                </div>
            )}
        </div>
    )
}
