import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: string | Date): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  }).format(new Date(date))
}

export function formatNumber(num: number): string {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + 'M'
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'K'
  }
  return num.toString()
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/--+/g, '-')
    .trim()
}

/**
 * Normalizes a user-provided or auto-generated slug into a URL-safe slug.
 * Decodes percent-encoded characters (e.g. %20) first so pasting encoded URLs converts cleanly.
 * Falls back to replacing whitespace with hyphens for non-ASCII slugs (e.g. Sinhala).
 */
export function sanitizeSlug(rawSlug: string, fallbackTitle: string = ""): string {
  let source = rawSlug.trim() || fallbackTitle.trim()
  try {
    source = decodeURIComponent(source)
  } catch {
    // Keep original if malformed percent-encoding
  }
  const asciiSlug = slugify(source).replace(/^-+|-+$/g, "")
  if (asciiSlug) return asciiSlug
  return source.toLowerCase().replace(/\s+/g, "-").replace(/--+/g, "-").replace(/^-+|-+$/g, "")
}

/**
 * Returns unique raw, URL-decoded, and sanitized candidates for a dynamic route slug param.
 * Handles cases where Next.js passes percent-encoded segments or legacy un-slugified URLs.
 */
export function getSlugCandidates(rawSlug: string): string[] {
  let decoded = rawSlug
  try {
    decoded = decodeURIComponent(rawSlug)
  } catch {
    decoded = rawSlug
  }
  const sanitized = sanitizeSlug(decoded)
  return Array.from(new Set([rawSlug, decoded, sanitized].filter(Boolean)))
}

export function getReadingTime(content: string): number {
  const wordsPerMinute = 200
  const words = content.trim().split(/\s+/).length
  return Math.ceil(words / wordsPerMinute)
}

export function truncate(str: string, length: number): string {
  if (str.length <= length) return str
  return str.slice(0, length) + '...'
}

export function generateExcerpt(content: string, maxLength: number = 160): string {
  const plainText = content
    .replace(/#{1,6}\s/g, '')
    .replace(/\*\*|__/g, '')
    .replace(/\*|_/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/`{1,3}[^`]*`{1,3}/g, '')
    .replace(/\n+/g, ' ')
    .trim()

  return truncate(plainText, maxLength)
}

export function transformGoogleDriveUrl(url: string | null | undefined): string {
  if (!url) return ""

  if (url.includes("drive.google.com") || url.includes("docs.google.com")) {
    const fileIdMatch = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/)
    if (fileIdMatch && fileIdMatch[1]) {
      return `https://drive.google.com/uc?export=download&id=${fileIdMatch[1]}`
    }

    const idParamMatch = url.match(/[?&]id=([a-zA-Z0-9_-]+)/)
    if (idParamMatch && idParamMatch[1]) {
      return `https://drive.google.com/uc?export=download&id=${idParamMatch[1]}`
    }
  }

  return url
}
