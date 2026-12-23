import { NextResponse } from "next/server"
import { getSiteUrl } from "@/lib/site-url"

/**
 * Public OpenAPI 3.1.0 schema for ChatGPT Custom GPT Actions.
 * Contains only API metadata (no secrets or database records).
 */
export async function GET() {
    const serverUrl = getSiteUrl()

    const spec = {
        openapi: "3.1.0",
        info: {
            title: "ThishVerse Publishing API",
            version: "1.0.0",
            description:
                "Create, inspect, and update bilingual (English and Sinhala) articles on ThishVerse. Posts default to draft unless status='published' is explicitly requested.",
        },
        servers: [{ url: serverUrl }],
        components: {
            securitySchemes: {
                bearerAuth: {
                    type: "http",
                    scheme: "bearer",
                },
            },
            schemas: {
                CreatePostRequest: {
                    type: "object",
                    required: ["title", "content"],
                    properties: {
                        title: { type: "string", description: "Article headline." },
                        content: { type: "string", description: "Full article body in Markdown format." },
                        excerpt: {
                            type: "string",
                            description: "Short 1-2 sentence summary used for SEO meta descriptions and article cards.",
                        },
                        slug: {
                            type: "string",
                            description:
                                "Optional URL-safe ASCII slug (e.g. 'how-black-holes-work-en' or 'how-black-holes-work-si'). Generated from title if omitted.",
                        },
                        language: {
                            type: "string",
                            enum: ["en", "si"],
                            default: "en",
                            description: "Target edition language: 'en' (English) or 'si' (Sinhala).",
                        },
                        status: {
                            type: "string",
                            enum: ["draft", "published"],
                            default: "draft",
                            description: "Publication state. Keep 'draft' unless the user explicitly asks to publish live.",
                        },
                        featured: {
                            type: "boolean",
                            default: false,
                            description: "Whether to feature this article in the homepage spotlight slider.",
                        },
                        cover_image_url: {
                            type: "string",
                            description: "Optional cover image URL.",
                        },
                        categories: {
                            type: "array",
                            items: { type: "string" },
                            description:
                                "Category slugs or names (fetch exact list first via listCategories, e.g. ['technology'], ['science']).",
                        },
                        tags: {
                            type: "array",
                            items: { type: "string" },
                            description: "Tag names (existing or new tags will be linked automatically).",
                        },
                    },
                },
                UpdatePostRequest: {
                    type: "object",
                    properties: {
                        title: { type: "string" },
                        content: { type: "string" },
                        excerpt: { type: "string" },
                        slug: { type: "string" },
                        language: { type: "string", enum: ["en", "si"] },
                        status: { type: "string", enum: ["draft", "published"] },
                        featured: { type: "boolean" },
                        cover_image_url: { type: "string" },
                        categories: { type: "array", items: { type: "string" } },
                        tags: { type: "array", items: { type: "string" } },
                    },
                },
            },
        },
        security: [{ bearerAuth: [] }],
        paths: {
            "/api/ai/categories": {
                get: {
                    operationId: "listCategories",
                    summary: "List all available blog categories and slugs",
                    responses: {
                        "200": {
                            description: "Array of categories with id, name, slug, and description.",
                        },
                    },
                },
            },
            "/api/ai/posts": {
                get: {
                    operationId: "listPosts",
                    summary: "List recent posts (draft or published) to check existing topics or find an ID",
                    parameters: [
                        { name: "language", in: "query", schema: { type: "string", enum: ["en", "si"] } },
                        { name: "status", in: "query", schema: { type: "string", enum: ["draft", "published"] } },
                        { name: "search", in: "query", schema: { type: "string" } },
                        { name: "limit", in: "query", schema: { type: "integer", default: 20 } },
                    ],
                    responses: {
                        "200": { description: "Matching posts with ids, slugs, status, and links." },
                    },
                },
                post: {
                    operationId: "createPost",
                    summary: "Create a new blog post (defaults to draft)",
                    requestBody: {
                        required: true,
                        content: {
                            "application/json": {
                                schema: { $ref: "#/components/schemas/CreatePostRequest" },
                            },
                        },
                    },
                    responses: {
                        "201": { description: "Created post with id, admin_url, and public_url." },
                    },
                },
            },
            "/api/ai/posts/{id}": {
                get: {
                    operationId: "getPost",
                    summary: "Get full details and Markdown content of a single post by ID",
                    parameters: [
                        { name: "id", in: "path", required: true, schema: { type: "string" } },
                    ],
                    responses: {
                        "200": { description: "Full post record including content, categories, and tags." },
                    },
                },
                patch: {
                    operationId: "updatePost",
                    summary: "Update an existing post (e.g. edit content or publish a draft)",
                    parameters: [
                        { name: "id", in: "path", required: true, schema: { type: "string" } },
                    ],
                    requestBody: {
                        required: true,
                        content: {
                            "application/json": {
                                schema: { $ref: "#/components/schemas/UpdatePostRequest" },
                            },
                        },
                    },
                    responses: {
                        "200": { description: "Updated post metadata and links." },
                    },
                },
            },
        },
    }

    return NextResponse.json(spec, {
        headers: {
            "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
        },
    })
}

