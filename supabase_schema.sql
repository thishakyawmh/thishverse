-- Table to track post views
CREATE TABLE IF NOT EXISTS public.post_views (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
    visitor_id UUID NOT NULL,
    view_date DATE DEFAULT CURRENT_DATE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    -- Add unique constraint to avoid double counting same visitor on the same day
    CONSTRAINT unique_post_visitor_date UNIQUE (post_id, visitor_id, view_date)
);

-- RLS (Row Level Security) Policies
ALTER TABLE public.post_views ENABLE ROW LEVEL SECURITY;

-- Allow anyone to select post views count
CREATE POLICY "Allow public read access to post views" ON public.post_views
    FOR SELECT TO public USING (true);

-- RPC function to record a post view safely and avoid duplicates
CREATE OR REPLACE FUNCTION public.record_post_view(
    p_post_id UUID,
    p_visitor_id UUID
)
RETURNS VOID AS $$
BEGIN
    INSERT INTO public.post_views (post_id, visitor_id, view_date)
    VALUES (p_post_id, p_visitor_id, CURRENT_DATE)
    ON CONFLICT (post_id, visitor_id, view_date) DO NOTHING;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execution permission to anonymous and authenticated users
GRANT EXECUTE ON FUNCTION public.record_post_view(UUID, UUID) TO anon, authenticated;

-- =========================================================================
-- Dashboard Stat RPC Functions
-- =========================================================================

-- 1. get_dashboard_stats
CREATE OR REPLACE FUNCTION public.get_dashboard_stats(target_user_id UUID DEFAULT NULL)
RETURNS TABLE (
    total_posts BIGINT,
    total_views BIGINT,
    total_likes BIGINT,
    total_comments BIGINT,
    pending_comments BIGINT,
    total_users BIGINT
) AS $$
DECLARE
    v_posts BIGINT;
    v_views BIGINT;
    v_likes BIGINT;
    v_comments BIGINT;
    v_pending BIGINT;
    v_users BIGINT;
BEGIN
    -- Count total posts
    SELECT COUNT(*) INTO v_posts 
    FROM public.posts 
    WHERE (target_user_id IS NULL OR author_id = target_user_id);

    -- Count total views
    SELECT COUNT(*) INTO v_views 
    FROM public.post_views pv
    JOIN public.posts p ON pv.post_id = p.id
    WHERE (target_user_id IS NULL OR p.author_id = target_user_id);

    -- Count total likes
    SELECT COUNT(*) INTO v_likes 
    FROM public.post_likes pl
    JOIN public.posts p ON pl.post_id = p.id
    WHERE (target_user_id IS NULL OR p.author_id = target_user_id);

    -- Count total comments
    SELECT COUNT(*) INTO v_comments 
    FROM public.comments c
    JOIN public.posts p ON c.post_id = p.id
    WHERE (target_user_id IS NULL OR p.author_id = target_user_id);

    -- Count pending comments
    SELECT COUNT(*) INTO v_pending 
    FROM public.comments c
    JOIN public.posts p ON c.post_id = p.id
    WHERE c.status = 'pending'
      AND (target_user_id IS NULL OR p.author_id = target_user_id);

    -- Count total users (profiles)
    SELECT COUNT(*) INTO v_users 
    FROM public.profiles;

    RETURN QUERY SELECT v_posts, v_views, v_likes, v_comments, v_pending, v_users;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.get_dashboard_stats(UUID) TO anon, authenticated;


-- 2. get_analytics
CREATE OR REPLACE FUNCTION public.get_analytics(days_back INT, target_user_id UUID DEFAULT NULL)
RETURNS TABLE (
    date DATE,
    views BIGINT,
    likes BIGINT,
    comments BIGINT
) AS $$
BEGIN
    RETURN QUERY
    WITH date_series AS (
        SELECT (CURRENT_DATE - i * INTERVAL '1 day')::DATE AS d_date
        FROM generate_series(0, days_back - 1) AS i
    ),
    v_stats AS (
        SELECT 
            pv.view_date AS item_date,
            COUNT(pv.id) AS view_count
        FROM public.post_views pv
        JOIN public.posts p ON pv.post_id = p.id
        WHERE (target_user_id IS NULL OR p.author_id = target_user_id)
          AND pv.view_date >= (CURRENT_DATE - (days_back - 1) * INTERVAL '1 day')::DATE
        GROUP BY pv.view_date
    ),
    l_stats AS (
        SELECT 
            pl.created_at::DATE AS item_date,
            COUNT(pl.id) AS like_count
        FROM public.post_likes pl
        JOIN public.posts p ON pl.post_id = p.id
        WHERE (target_user_id IS NULL OR p.author_id = target_user_id)
          AND pl.created_at::DATE >= (CURRENT_DATE - (days_back - 1) * INTERVAL '1 day')::DATE
        GROUP BY pl.created_at::DATE
    ),
    c_stats AS (
        SELECT 
            c.created_at::DATE AS item_date,
            COUNT(c.id) AS comment_count
        FROM public.comments c
        JOIN public.posts p ON c.post_id = p.id
        WHERE (target_user_id IS NULL OR p.author_id = target_user_id)
          AND c.created_at::DATE >= (CURRENT_DATE - (days_back - 1) * INTERVAL '1 day')::DATE
        GROUP BY c.created_at::DATE
    )
    SELECT 
        ds.d_date AS date,
        COALESCE(v.view_count, 0)::BIGINT AS views,
        COALESCE(l.like_count, 0)::BIGINT AS likes,
        COALESCE(c.comment_count, 0)::BIGINT AS comments
    FROM date_series ds
    LEFT JOIN v_stats v ON ds.d_date = v.item_date
    LEFT JOIN l_stats l ON ds.d_date = l.item_date
    LEFT JOIN c_stats c ON ds.d_date = c.item_date
    ORDER BY ds.d_date ASC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.get_analytics(INT, UUID) TO anon, authenticated;


-- 3. get_top_posts_by_views
CREATE OR REPLACE FUNCTION public.get_top_posts_by_views(limit_count INT, target_user_id UUID DEFAULT NULL)
RETURNS TABLE (
    id UUID,
    title TEXT,
    slug TEXT,
    view_count BIGINT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        p.id,
        p.title,
        p.slug,
        COUNT(pv.id)::BIGINT AS view_count
    FROM public.posts p
    LEFT JOIN public.post_views pv ON p.id = pv.post_id
    WHERE (target_user_id IS NULL OR p.author_id = target_user_id)
      AND p.status = 'published'
    GROUP BY p.id, p.title, p.slug
    ORDER BY view_count DESC, p.title ASC
    LIMIT limit_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.get_top_posts_by_views(INT, UUID) TO anon, authenticated;

-- =========================================================================
-- Profile Auto-Sync Trigger
-- =========================================================================

-- Trigger function to handle inserting a profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name, avatar_url, role)
    VALUES (
        new.id,
        new.email,
        COALESCE(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
        COALESCE(new.raw_user_meta_data->>'avatar_url', new.raw_user_meta_data->>'picture'),
        'reader'
    )
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to execute the function on signup
CREATE OR REPLACE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

