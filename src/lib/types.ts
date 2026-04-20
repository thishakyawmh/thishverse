export interface Profile {
    id: string
    full_name: string | null
    email: string
    avatar_url: string | null
    role: 'reader' | 'admin' | 'content_manager'
    created_at: string
}

export interface Category {
    id: string
    name: string
    slug: string
    description: string | null
    created_at: string
}

export interface Tag {
    id: string
    name: string
    slug: string
    created_at: string
}

export interface Post {
    id: string
    title: string
    slug: string
    excerpt: string | null
    content: string
    cover_image_url: string | null
    gallery_enabled: boolean
    gallery_images: string[]
    author_id: string
    status: 'draft' | 'published'
    featured: boolean
    language: string
    published_at: string | null
    created_at: string
    updated_at: string
    author?: Profile
    categories?: Category[]
    tags?: Tag[]
    view_count?: number
    like_count?: number
    comment_count?: number
}

export interface PostView {
    id: string
    post_id: string
    visitor_id: string
    view_date: string
    created_at: string
}

export interface PostLike {
    id: string
    post_id: string
    user_id: string
    created_at: string
}

export interface Comment {
    id: string
    post_id: string
    user_id: string
    content: string
    status: 'pending' | 'approved' | 'rejected'
    created_at: string
    user?: Profile
}

export interface PostWithRelations extends Post {
    author: Profile
    categories: Category[]
    tags: Tag[]
    view_count: number
    like_count: number
    comment_count: number
}
