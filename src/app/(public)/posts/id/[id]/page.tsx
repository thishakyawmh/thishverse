import { createClient } from "@/lib/supabase/server"
import { redirect, notFound } from "next/navigation"

export const dynamic = "force-dynamic"

interface PostByIdRootPageProps {
    params: Promise<{ id: string }>
}

export default async function PostByIdRootPage({ params }: PostByIdRootPageProps) {
    const { id } = await params
    const supabase = await createClient()

    // Retrieve post by unique ID along with its language code
    const { data: post } = await supabase
        .from("posts")
        .select("slug, language")
        .eq("id", id)
        .eq("status", "published")
        .single()

    if (!post) {
        notFound()
    }

    // Redirect to the post's canonical URL in its correct language code
    redirect(`/${post.language || "en"}/posts/${post.slug}`)
}
