/**
 * Centralized Site URL & SEO helper for ThishVerse.
 *
 * Ensures consistent canonical URLs across:
 * - Next.js Metadata (metadataBase, Open Graph, Twitter, Alternates)
 * - Dynamic XML Sitemap (sitemap.xml)
 * - Robots configuration (robots.txt)
 * - RSS Feed (rss.xml)
 *
 * Priority Resolution:
 * 1. process.env.SITE_URL (Recommended Vercel environment variable)
 * 2. process.env.NEXT_PUBLIC_SITE_URL (Legacy / client-accessible variable)
 * 3. process.env.VERCEL_PROJECT_PRODUCTION_URL (Vercel system variable, e.g. "www.thishverse.com")
 * 4. process.env.VERCEL_URL (Vercel deployment variable)
 * 5. Production fallback: "https://www.thishverse.com"
 * 6. Development fallback: "http://localhost:3000"
 */

export const CANONICAL_SITE_URL = "https://www.thishverse.com"

function ensureProtocol(url: string): string {
    if (url.startsWith("http://") || url.startsWith("https://")) {
        return url
    }
    return `https://${url}`
}

export function getSiteUrl(): string {
    const rawUrl = process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL
    const isProd = process.env.NODE_ENV === "production" || process.env.VERCEL === "1"

    if (rawUrl) {
        const cleaned = ensureProtocol(rawUrl.trim()).replace(/\/+$/, "")
        const isLocalhost = cleaned.includes("localhost") || cleaned.includes("127.0.0.1")
        const isPlaceholder = cleaned.includes("techalphabet.com")

        // Never leak localhost or placeholder domains in production builds or deployments
        if (isProd && (isLocalhost || isPlaceholder)) {
            return CANONICAL_SITE_URL
        }

        return cleaned
    }

    // Check Vercel system environment variables
    if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
        return ensureProtocol(process.env.VERCEL_PROJECT_PRODUCTION_URL.trim()).replace(/\/+$/, "")
    }

    if (process.env.VERCEL_URL) {
        return ensureProtocol(process.env.VERCEL_URL.trim()).replace(/\/+$/, "")
    }

    // Default by environment
    if (!isProd) {
        return "http://localhost:3000"
    }

    return CANONICAL_SITE_URL
}

/**
 * Returns an absolute URL for a given pathname.
 * Handles leading/trailing slashes gracefully.
 *
 * Examples:
 *   getAbsoluteUrl("/en") => "https://www.thishverse.com/en"
 *   getAbsoluteUrl("en/posts/hello") => "https://www.thishverse.com/en/posts/hello"
 *   getAbsoluteUrl("/") => "https://www.thishverse.com"
 */
export function getAbsoluteUrl(path: string = ""): string {
    const base = getSiteUrl()
    if (!path || path === "/" || path === "") {
        return base
    }

    const normalizedPath = path.startsWith("/") ? path : `/${path}`
    return `${base}${normalizedPath.replace(/\/+$/, "")}`
}

/**
 * Returns a new URL object for Next.js metadataBase.
 */
export function getMetadataBase(): URL {
    return new URL(getSiteUrl())
}
