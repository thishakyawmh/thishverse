import { createClient } from "@/lib/supabase/server"
import { redirect, notFound } from "next/navigation"

interface PostByIdPageProps {
    params: Promise<{ id: string; lang: string }>
}

export default async function PostByIdPage({ params }: PostByIdPageProps) {
    const { id, lang } = await params
    const supabase = await createClient()

    // Look up the post by its unique ID
    const { data: post } = await supabase
        .from("posts")
        .select("slug")
        .eq("id", id)
        .eq("status", "published")
        .single()

    if (!post) {
        notFound()
    }

    // Redirect to the canonical slug-based URL
    redirect(`/${lang}/posts/${post.slug}`)
}
