import { createClient } from "@/lib/supabase/server"
import { redirect, notFound } from "next/navigation"
import type { Metadata } from "next"
import { transformGoogleDriveUrl } from "@/lib/utils"

export const dynamic = "force-dynamic"

interface PostByIdRootPageProps {
    params: Promise<{ id: string }>
}

async function getPostById(id: string) {
    const supabase = await createClient()

    const { data: post } = await supabase
        .from("posts")
        .select(`
            id,
            title,
            excerpt,
            slug,
            language,
            cover_image_url,
            published_at,
            updated_at,
            author:profiles!posts_author_id_fkey(full_name)
        `)
        .eq("id", id)
        .eq("status", "published")
        .single()

    return post
}

export async function generateMetadata({ params }: PostByIdRootPageProps): Promise<Metadata> {
    const { id } = await params
    const post = await getPostById(id)

    if (!post) {
        return { title: "Post Not Found" }
    }

    const postLang = post.language || "en"
    const canonicalPath = `/${postLang}/posts/${encodeURIComponent(post.slug)}`
    const rawImage = post.cover_image_url ? transformGoogleDriveUrl(post.cover_image_url) : undefined
    const images = rawImage
        ? [
            {
                url: rawImage,
                width: 1200,
                height: 630,
                alt: post.title,
            },
        ]
        : undefined

    const authorData = post.author as unknown as { full_name: string } | null

    return {
        title: post.title,
        description: post.excerpt || "",
        alternates: {
            canonical: canonicalPath,
        },
        openGraph: {
            title: post.title,
            description: post.excerpt || "",
            type: "article",
            url: canonicalPath,
            publishedTime: post.published_at || undefined,
            modifiedTime: post.updated_at || undefined,
            authors: authorData?.full_name ? [authorData.full_name] : undefined,
            images,
            locale: postLang === "si" ? "si_LK" : "en_US",
        },
        twitter: {
            card: "summary_large_image",
            title: post.title,
            description: post.excerpt || "",
            images: rawImage ? [rawImage] : undefined,
        },
    }
}

export default async function PostByIdRootPage({ params }: PostByIdRootPageProps) {
    const { id } = await params
    const post = await getPostById(id)

    if (!post) {
        notFound()
    }

    // Redirect to the post's canonical URL in its correct language code
    redirect(`/${post.language || "en"}/posts/${encodeURIComponent(post.slug)}`)
}
