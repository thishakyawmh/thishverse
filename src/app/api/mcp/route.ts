import { NextResponse } from "next/server"
import { authenticateAiRequest } from "@/lib/ai-auth"
import {
    createAiPost,
    getPostByIdOrSlug,
    listCategories,
    listPosts,
    updateAiPost,
    type CreateAiPostInput,
    type UpdateAiPostInput,
} from "@/lib/ai-publishing"

const SUPPORTED_PROTOCOL_VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"] as const

interface JsonRpcRequest {
    jsonrpc?: string
    id?: string | number | null
    method?: string
    params?: Record<string, unknown>
}

const MCP_TOOLS = [
    {
        name: "list_categories",
        description:
            "List all available ThishVerse blog categories (id, name, slug, description). Call this before create_post to pick valid category slugs.",
        inputSchema: {
            type: "object",
            properties: {},
            additionalProperties: false,
        },
    },
    {
        name: "list_posts",
        description:
            "List recent ThishVerse posts (draft or published) to check existing topics, avoid duplicates, or locate a post id to edit/publish.",
        inputSchema: {
            type: "object",
            properties: {
                language: { type: "string", enum: ["en", "si"], description: "Filter by edition language." },
                status: { type: "string", enum: ["draft", "published"], description: "Filter by publish status." },
                search: { type: "string", description: "Search keyword in title or excerpt." },
                limit: { type: "integer", minimum: 1, maximum: 50, description: "Max posts to return (default 20)." },
            },
            additionalProperties: false,
        },
    },
    {
        name: "get_post",
        description: "Fetch the full details and Markdown content of a post by its UUID id or slug.",
        inputSchema: {
            type: "object",
            properties: {
                id: { type: "string", description: "Post UUID." },
                slug: { type: "string", description: "Post slug." },
            },
            additionalProperties: false,
        },
    },
    {
        name: "create_post",
        description:
            "Create a new ThishVerse blog post in English ('en') or Sinhala ('si'). Saves as 'draft' by default unless status='published' is explicitly requested.",
        inputSchema: {
            type: "object",
            required: ["title", "content"],
            properties: {
                title: { type: "string", description: "Article headline." },
                content: { type: "string", description: "Full Markdown article content." },
                excerpt: { type: "string", description: "Short 1-2 sentence SEO summary." },
                slug: {
                    type: "string",
                    description:
                        "Optional URL-safe ASCII slug (e.g. 'quantum-computing-basics-en' or '...-si'). Auto-generated from title if omitted.",
                },
                language: { type: "string", enum: ["en", "si"], default: "en" },
                status: {
                    type: "string",
                    enum: ["draft", "published"],
                    default: "draft",
                    description: "Keep 'draft' unless the user explicitly asks to publish live.",
                },
                featured: { type: "boolean", default: false },
                cover_image_url: { type: "string", description: "Optional cover image URL." },
                categories: {
                    type: "array",
                    items: { type: "string" },
                    description: "Category slugs or names (e.g. ['technology'], ['science']).",
                },
                tags: {
                    type: "array",
                    items: { type: "string" },
                    description: "Tag names; missing tags are created automatically.",
                },
            },
            additionalProperties: false,
        },
    },
    {
        name: "update_post",
        description: "Update an existing post by id (edit title, content, categories, tags, or publish a draft).",
        inputSchema: {
            type: "object",
            required: ["id"],
            properties: {
                id: { type: "string", description: "UUID of the post to update." },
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
            additionalProperties: false,
        },
    },
]

const TOOL_HANDLERS: Record<string, (args: Record<string, unknown>) => Promise<unknown>> = {
    list_categories: async () => ({ categories: await listCategories() }),
    list_posts: async (args) => ({
        posts: await listPosts({
            language: typeof args.language === "string" ? args.language : undefined,
            status: typeof args.status === "string" ? args.status : undefined,
            search: typeof args.search === "string" ? args.search : undefined,
            limit: typeof args.limit === "number" ? args.limit : undefined,
        }),
    }),
    get_post: async (args) => ({
        post: await getPostByIdOrSlug({
            id: typeof args.id === "string" ? args.id : undefined,
            slug: typeof args.slug === "string" ? args.slug : undefined,
        }),
    }),
    create_post: async (args) => ({
        post: await createAiPost(args as unknown as CreateAiPostInput),
    }),
    update_post: async (args) => {
        const { id, ...patch } = args
        return {
            post: await updateAiPost(typeof id === "string" ? id : "", patch as unknown as UpdateAiPostInput),
        }
    },
}

function jsonRpcResult(id: string | number | null, result: unknown) {
    return { jsonrpc: "2.0", id, result }
}

function jsonRpcError(id: string | number | null, code: number, message: string) {
    return { jsonrpc: "2.0", id, error: { code, message } }
}

async function handleRpcMessage(msg: JsonRpcRequest) {
    // Notifications carry no id and expect no JSON-RPC response object
    if (msg.id === undefined) {
        return null
    }

    const id = msg.id ?? null
    const method = msg.method

    if (!method || msg.jsonrpc !== "2.0") {
        return jsonRpcError(id, -32600, "Invalid JSON-RPC 2.0 request")
    }

    if (method === "initialize") {
        const requestedVersion = typeof msg.params?.protocolVersion === "string" ? msg.params.protocolVersion : ""
        const protocolVersion = SUPPORTED_PROTOCOL_VERSIONS.includes(
            requestedVersion as (typeof SUPPORTED_PROTOCOL_VERSIONS)[number]
        )
            ? requestedVersion
            : SUPPORTED_PROTOCOL_VERSIONS[1]

        return jsonRpcResult(id, {
            protocolVersion,
            capabilities: { tools: { listChanged: false } },
            serverInfo: { name: "thishverse-mcp", version: "1.0.0" },
            instructions:
                "Use list_categories to inspect valid categories before creating a post. Default status is 'draft' unless the user explicitly tells you to publish.",
        })
    }

    if (method === "ping") {
        return jsonRpcResult(id, {})
    }

    if (method === "tools/list") {
        return jsonRpcResult(id, { tools: MCP_TOOLS })
    }

    if (method === "tools/call") {
        const toolName = typeof msg.params?.name === "string" ? msg.params.name : ""
        const handler = TOOL_HANDLERS[toolName]
        if (!handler) {
            return jsonRpcError(id, -32602, `Unknown tool: ${toolName}`)
        }

        const args = (msg.params?.arguments as Record<string, unknown> | undefined) || {}
        try {
            const data = await handler(args)
            return jsonRpcResult(id, {
                content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
            })
        } catch (error) {
            const message = error instanceof Error ? error.message : "Tool execution failed"
            return jsonRpcResult(id, {
                isError: true,
                content: [{ type: "text", text: message }],
            })
        }
    }

    return jsonRpcError(id, -32601, `Method not found: ${method}`)
}

export async function POST(request: Request) {
    const authError = authenticateAiRequest(request)
    if (authError) return authError

    let payload: unknown
    try {
        payload = await request.json()
    } catch {
        return NextResponse.json(jsonRpcError(null, -32700, "Parse error: invalid JSON"), { status: 400 })
    }

    if (Array.isArray(payload)) {
        const responses = (await Promise.all(payload.map((item) => handleRpcMessage(item as JsonRpcRequest)))).filter(
            Boolean
        )
        if (responses.length === 0) {
            return new Response(null, { status: 202 })
        }
        return NextResponse.json(responses)
    }

    const response = await handleRpcMessage(payload as JsonRpcRequest)
    if (response === null) {
        return new Response(null, { status: 202 })
    }

    return NextResponse.json(response)
}

export async function GET(request: Request) {
    const authError = authenticateAiRequest(request)
    if (authError) return authError

    return NextResponse.json(
        { error: "Use POST for MCP Streamable HTTP JSON-RPC requests." },
        { status: 405, headers: { Allow: "POST, DELETE" } }
    )
}

export async function DELETE(request: Request) {
    const authError = authenticateAiRequest(request)
    if (authError) return authError

    return new Response(null, { status: 204 })
}

