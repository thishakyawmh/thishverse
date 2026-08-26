"use client"

import { useEditor, EditorContent } from "@tiptap/react"
import { Extension } from "@tiptap/core"
import StarterKit from "@tiptap/starter-kit"
import Underline from "@tiptap/extension-underline"
import Link from "@tiptap/extension-link"
import { TextStyle } from "@tiptap/extension-text-style"
import Color from "@tiptap/extension-color"
import Highlight from "@tiptap/extension-highlight"
import Image from "@tiptap/extension-image"
import Table from "@tiptap/extension-table"
import TableRow from "@tiptap/extension-table-row"
import TableCell from "@tiptap/extension-table-cell"
import TableHeader from "@tiptap/extension-table-header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Toggle } from "@/components/ui/toggle"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
    Bold,
    Italic,
    Underline as UnderlineIcon,
    Strikethrough,
    Code,
    List,
    ListOrdered,
    Quote,
    Heading1,
    Heading2,
    Heading3,
    Link as LinkIcon,
    Unlink,
    ImageIcon,
    Highlighter,
    Palette,
    Undo,
    Redo,
    Minus,
    Table as TableIcon,
    Maximize2,
    Minimize2,
} from "lucide-react"
import { useCallback, useState, useEffect } from "react"
import { cn, transformGoogleDriveUrl } from "@/lib/utils"

interface RichTextEditorProps {
    content: string
    onChange: (content: string) => void
    placeholder?: string
}

const COLORS = [
    "#000000", "#374151", "#6B7280", "#9CA3AF",
    "#EF4444", "#F97316", "#EAB308", "#22C55E",
    "#14B8A6", "#3B82F6", "#8B5CF6", "#EC4899",
]

const HIGHLIGHT_COLORS = [
    "#FEF3C7", "#FEE2E2", "#DBEAFE", "#D1FAE5",
    "#E0E7FF", "#FCE7F3", "#F3E8FF", "#ECFDF5",
]

const LineHeight = Extension.create({
    name: 'lineHeight',
    addOptions() {
        return {
            types: ['heading', 'paragraph'],
        }
    },
    addGlobalAttributes() {
        return [
            {
                types: this.options.types,
                attributes: {
                    lineHeight: {
                        default: null,
                        parseHTML: element => element.style.lineHeight || element.getAttribute('style')?.match(/line-height:\s*([^;]+)/)?.[1] || null,
                        renderHTML: attributes => {
                            if (!attributes.lineHeight) return {}
                            return { style: `line-height: ${attributes.lineHeight}` }
                        },
                    },
                },
            },
        ]
    },
})

const LINE_HEIGHTS = [
    { label: "Normal (1.85)", value: "normal" },
    { label: "1.0 (Single)", value: "1.0" },
    { label: "1.15", value: "1.15" },
    { label: "1.25", value: "1.25" },
    { label: "1.5", value: "1.5" },
    { label: "1.75", value: "1.75" },
    { label: "2.0 (Double)", value: "2.0" },
]

const LineHeightIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        {...props}
    >
        <path d="m3 7 3-3 3 3M6 4v16m-3-3 3 3 3-3" />
        <path d="M13 6h8M13 12h8M13 18h8" />
    </svg>
)

export function RichTextEditor({ content, onChange }: RichTextEditorProps) {
    const [linkUrl, setLinkUrl] = useState("")
    const [imageUrl, setImageUrl] = useState("")
    const [tableRows, setTableRows] = useState(3)
    const [tableCols, setTableCols] = useState(3)
    const [isFullscreen, setIsFullscreen] = useState(false)
    const [isLinkPopoverOpen, setIsLinkPopoverOpen] = useState(false)
    const [isImagePopoverOpen, setIsImagePopoverOpen] = useState(false)

    useEffect(() => {
        if (isFullscreen) {
            document.body.style.overflow = "hidden"
        } else {
            document.body.style.overflow = ""
        }
        return () => {
            document.body.style.overflow = ""
        }
    }, [isFullscreen])

    const editor = useEditor({
        immediatelyRender: false,
        extensions: [
            StarterKit.configure({
                heading: {
                    levels: [1, 2, 3],
                },
            }),
            Underline,
            Link.configure({
                openOnClick: false,
                HTMLAttributes: {
                    class: "text-primary underline",
                },
            }),
            TextStyle,
            Color,
            Highlight.configure({
                multicolor: true,
            }),
            Image.configure({
                HTMLAttributes: {
                    class: "rounded-lg max-w-full h-auto",
                },
            }),
            Table.configure({
                HTMLAttributes: {
                    class: "border-collapse w-full my-4",
                },
            }),
            TableRow,
            TableHeader,
            TableCell,
            LineHeight,
        ],
        content: content,
        onUpdate: ({ editor }) => {
            onChange(editor.getHTML())
        },
        editorProps: {
            attributes: {
                class: "prose prose-sm dark:prose-invert max-w-none min-h-[400px] p-4 focus:outline-none",
            },
        },
    })

    const setLink = useCallback(() => {
        if (!editor) return

        if (linkUrl === "") {
            editor.chain().focus().extendMarkRange("link").unsetLink().run()
            return
        }

        editor
            .chain()
            .focus()
            .extendMarkRange("link")
            .setLink({ href: linkUrl })
            .run()

        setLinkUrl("")
        setIsLinkPopoverOpen(false)
    }, [editor, linkUrl])

    const addImage = useCallback(() => {
        if (!editor || !imageUrl) return

        const directUrl = transformGoogleDriveUrl(imageUrl)
        editor.chain().focus().setImage({ src: directUrl }).run()
        setImageUrl("")
        setIsImagePopoverOpen(false)
    }, [editor, imageUrl])

    const insertTable = useCallback(() => {
        if (!editor) return
        editor
            .chain()
            .focus()
            .insertTable({ rows: tableRows, cols: tableCols, withHeaderRow: true })
            .run()
    }, [editor, tableRows, tableCols])

    const setLineHeight = (value: string) => {
        if (!editor) return
        if (value === "normal") {
            editor.chain().focus()
                .resetAttributes("paragraph", "lineHeight")
                .resetAttributes("heading", "lineHeight")
                .run()
        } else {
            editor.chain().focus()
                .updateAttributes("paragraph", { lineHeight: value })
                .updateAttributes("heading", { lineHeight: value })
                .run()
        }
    }

    const activeLineHeight = editor ? (editor.getAttributes("paragraph").lineHeight || editor.getAttributes("heading").lineHeight || "normal") : "normal"

    if (!editor) {
        return (
            <div className="border rounded-lg p-4 min-h-[400px] bg-muted/30 animate-pulse" />
        )
    }

    return (
        <div className={cn(
            "border rounded-lg bg-background",
            isFullscreen ? "fixed inset-0 z-50 flex flex-col h-screen w-screen rounded-none overflow-hidden" : "relative"
        )}>
            {/* Header bar only visible in fullscreen */}
            {isFullscreen && (
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between px-6 py-3 border-b bg-card gap-2">
                    <div className="flex flex-col">
                        <span className="text-sm font-black tracking-widest text-primary uppercase">
                            Full Screen Editor
                        </span>
                        <span className="text-[10px] text-muted-foreground font-medium">
                            Changes are auto-saved back to the form page.
                        </span>
                    </div>
                    <Button
                        onClick={() => setIsFullscreen(false)}
                        className="btn-gradient font-bold text-xs px-4 py-2 hover:scale-[1.02] active:scale-[0.98]"
                    >
                        Save & Close
                    </Button>
                </div>
            )}

            {/* Toolbar */}
            <div className={cn(
                "border-b bg-muted/30 p-2 flex flex-wrap gap-1 items-center",
                isFullscreen ? "sticky top-0 z-10 bg-card/95 backdrop-blur-xs shadow-sm" : ""
            )}>
                {/* Undo/Redo */}
                <div className="flex items-center gap-0.5 pr-2 border-r mr-2">
                    <Toggle
                        size="sm"
                        pressed={false}
                        onPressedChange={() => editor.chain().focus().undo().run()}
                        disabled={!editor.can().undo()}
                    >
                        <Undo className="h-4 w-4" />
                    </Toggle>
                    <Toggle
                        size="sm"
                        pressed={false}
                        onPressedChange={() => editor.chain().focus().redo().run()}
                        disabled={!editor.can().redo()}
                    >
                        <Redo className="h-4 w-4" />
                    </Toggle>
                </div>

                {/* Text Formatting */}
                <div className="flex items-center gap-0.5 pr-2 border-r mr-2">
                    <Toggle
                        size="sm"
                        pressed={editor.isActive("bold")}
                        onPressedChange={() => editor.chain().focus().toggleBold().run()}
                    >
                        <Bold className="h-4 w-4" />
                    </Toggle>
                    <Toggle
                        size="sm"
                        pressed={editor.isActive("italic")}
                        onPressedChange={() => editor.chain().focus().toggleItalic().run()}
                    >
                        <Italic className="h-4 w-4" />
                    </Toggle>
                    <Toggle
                        size="sm"
                        pressed={editor.isActive("underline")}
                        onPressedChange={() => editor.chain().focus().toggleUnderline().run()}
                    >
                        <UnderlineIcon className="h-4 w-4" />
                    </Toggle>
                    <Toggle
                        size="sm"
                        pressed={editor.isActive("strike")}
                        onPressedChange={() => editor.chain().focus().toggleStrike().run()}
                    >
                        <Strikethrough className="h-4 w-4" />
                    </Toggle>
                    <Toggle
                        size="sm"
                        pressed={editor.isActive("code")}
                        onPressedChange={() => editor.chain().focus().toggleCode().run()}
                    >
                        <Code className="h-4 w-4" />
                    </Toggle>
                </div>

                {/* Line Height */}
                <div className="flex items-center gap-0.5 pr-2 border-r mr-2">
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button
                                variant="ghost"
                                size="sm"
                                className={`h-8 px-2 flex items-center gap-1.5 ${activeLineHeight !== "normal" ? "bg-muted text-primary" : ""}`}
                                title="Line Spacing"
                            >
                                <LineHeightIcon className="h-4 w-4" />
                                <span className="text-[10px] font-bold">
                                    {activeLineHeight === "normal" ? "1.85" : activeLineHeight}
                                </span>
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-36 p-1" align="start">
                            <div className="flex flex-col gap-0.5">
                                {LINE_HEIGHTS.map((lh) => (
                                    <button
                                        key={lh.value}
                                        className={`w-full text-left px-2.5 py-1.5 rounded text-xs hover:bg-muted transition-colors ${activeLineHeight === lh.value ? "bg-muted font-bold text-primary" : ""}`}
                                        onClick={() => setLineHeight(lh.value)}
                                    >
                                        {lh.label}
                                    </button>
                                ))}
                            </div>
                        </PopoverContent>
                    </Popover>
                </div>

                {/* Headings */}
                <div className="flex items-center gap-0.5 pr-2 border-r mr-2">
                    <Toggle
                        size="sm"
                        pressed={editor.isActive("heading", { level: 1 })}
                        onPressedChange={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
                    >
                        <Heading1 className="h-4 w-4" />
                    </Toggle>
                    <Toggle
                        size="sm"
                        pressed={editor.isActive("heading", { level: 2 })}
                        onPressedChange={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
                    >
                        <Heading2 className="h-4 w-4" />
                    </Toggle>
                    <Toggle
                        size="sm"
                        pressed={editor.isActive("heading", { level: 3 })}
                        onPressedChange={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
                    >
                        <Heading3 className="h-4 w-4" />
                    </Toggle>
                </div>

                {/* Lists & Quote */}
                <div className="flex items-center gap-0.5 pr-2 border-r mr-2">
                    <Toggle
                        size="sm"
                        pressed={editor.isActive("bulletList")}
                        onPressedChange={() => editor.chain().focus().toggleBulletList().run()}
                    >
                        <List className="h-4 w-4" />
                    </Toggle>
                    <Toggle
                        size="sm"
                        pressed={editor.isActive("orderedList")}
                        onPressedChange={() => editor.chain().focus().toggleOrderedList().run()}
                    >
                        <ListOrdered className="h-4 w-4" />
                    </Toggle>
                    <Toggle
                        size="sm"
                        pressed={editor.isActive("blockquote")}
                        onPressedChange={() => editor.chain().focus().toggleBlockquote().run()}
                    >
                        <Quote className="h-4 w-4" />
                    </Toggle>
                    <Toggle
                        size="sm"
                        pressed={false}
                        onPressedChange={() => editor.chain().focus().setHorizontalRule().run()}
                    >
                        <Minus className="h-4 w-4" />
                    </Toggle>
                </div>

                {/* Colors */}
                <div className="flex items-center gap-0.5 pr-2 border-r mr-2">
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                <Palette className="h-4 w-4" />
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-2">
                            <div className="grid grid-cols-4 gap-1">
                                {COLORS.map((color) => (
                                    <button
                                        key={color}
                                        className="w-6 h-6 rounded border hover:scale-110 transition-transform"
                                        style={{ backgroundColor: color }}
                                        onClick={() => editor.chain().focus().setColor(color).run()}
                                    />
                                ))}
                            </div>
                            <Button
                                variant="ghost"
                                size="sm"
                                className="w-full mt-2"
                                onClick={() => editor.chain().focus().unsetColor().run()}
                            >
                                Reset Color
                            </Button>
                        </PopoverContent>
                    </Popover>

                    <Popover>
                        <PopoverTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                <Highlighter className="h-4 w-4" />
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-2">
                            <div className="grid grid-cols-4 gap-1">
                                {HIGHLIGHT_COLORS.map((color) => (
                                    <button
                                        key={color}
                                        className="w-6 h-6 rounded border hover:scale-110 transition-transform"
                                        style={{ backgroundColor: color }}
                                        onClick={() => editor.chain().focus().toggleHighlight({ color }).run()}
                                    />
                                ))}
                            </div>
                            <Button
                                variant="ghost"
                                size="sm"
                                className="w-full mt-2"
                                onClick={() => editor.chain().focus().unsetHighlight().run()}
                            >
                                Remove Highlight
                            </Button>
                        </PopoverContent>
                    </Popover>
                </div>

                {/* Link */}
                <div className="flex items-center gap-0.5 pr-2 border-r mr-2">
                    <Popover open={isLinkPopoverOpen} onOpenChange={setIsLinkPopoverOpen}>
                        <PopoverTrigger asChild>
                            <Button
                                variant="ghost"
                                size="sm"
                                className={`h-8 w-8 p-0 ${editor.isActive("link") ? "bg-muted" : ""}`}
                            >
                                <LinkIcon className="h-4 w-4" />
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-80">
                            <div className="flex gap-2">
                                <Input
                                    placeholder="https://example.com"
                                    value={linkUrl}
                                    onChange={(e) => setLinkUrl(e.target.value)}
                                    onKeyDown={(e) => e.key === "Enter" && setLink()}
                                  className="h-8"
                                />
                                <Button size="sm" onClick={setLink}>
                                    Add
                                </Button>
                            </div>
                        </PopoverContent>
                    </Popover>
                    {editor.isActive("link") && (
                        <Toggle
                            size="sm"
                            pressed={false}
                            onPressedChange={() => editor.chain().focus().unsetLink().run()}
                        >
                            <Unlink className="h-4 w-4" />
                        </Toggle>
                    )}
                </div>

                {/* Image */}
                <Popover open={isImagePopoverOpen} onOpenChange={setIsImagePopoverOpen}>
                    <PopoverTrigger asChild>
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                            <ImageIcon className="h-4 w-4" />
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-80">
                        <div className="flex gap-2">
                            <Input
                                placeholder="Image URL"
                                value={imageUrl}
                                onChange={(e) => setImageUrl(e.target.value)}
                                onKeyDown={(e) => e.key === "Enter" && addImage()}
                              className="h-8"
                            />
                            <Button size="sm" onClick={addImage}>
                                Add
                            </Button>
                        </div>
                    </PopoverContent>
                </Popover>

                {/* Table */}
                <Popover>
                    <PopoverTrigger asChild>
                        <Button
                            variant="ghost"
                            size="sm"
                            className={`h-8 w-8 p-0 ${editor.isActive("table") ? "bg-muted text-primary" : ""}`}
                        >
                            <TableIcon className="h-4 w-4" />
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-60 p-3" align="end">
                        {!editor.isActive("table") ? (
                            <div className="space-y-3">
                                <h4 className="font-semibold text-xs text-muted-foreground uppercase tracking-widest">Insert Table</h4>
                                <div className="grid grid-cols-2 gap-2">
                                    <div className="space-y-1">
                                        <label className="text-[10px] uppercase font-bold text-muted-foreground">Rows</label>
                                        <Input
                                            type="number"
                                            min={1}
                                            max={10}
                                            value={tableRows}
                                            onChange={(e) => setTableRows(Math.max(1, parseInt(e.target.value) || 1))}
                                            className="h-8"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[10px] uppercase font-bold text-muted-foreground">Columns</label>
                                        <Input
                                            type="number"
                                            min={1}
                                            max={10}
                                            value={tableCols}
                                            onChange={(e) => setTableCols(Math.max(1, parseInt(e.target.value) || 1))}
                                            className="h-8"
                                        />
                                    </div>
                                </div>
                                <Button size="sm" className="w-full mt-1" onClick={insertTable}>
                                    Insert Table
                                </Button>
                            </div>
                        ) : (
                            <div className="space-y-2">
                                <h4 className="font-semibold text-xs text-muted-foreground uppercase tracking-widest mb-1">Table Controls</h4>
                                <div className="grid grid-cols-2 gap-1.5 text-xs">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="h-7 px-2 justify-start text-[11px]"
                                        onClick={() => editor.chain().focus().addRowBefore().run()}
                                    >
                                        Add Row Above
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="h-7 px-2 justify-start text-[11px]"
                                        onClick={() => editor.chain().focus().addRowAfter().run()}
                                    >
                                        Add Row Below
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="h-7 px-2 justify-start text-[11px]"
                                        onClick={() => editor.chain().focus().addColumnBefore().run()}
                                    >
                                        Add Col Left
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="h-7 px-2 justify-start text-[11px]"
                                        onClick={() => editor.chain().focus().addColumnAfter().run()}
                                    >
                                        Add Col Right
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="h-7 px-2 justify-start text-[11px] text-destructive hover:text-destructive"
                                        onClick={() => editor.chain().focus().deleteRow().run()}
                                    >
                                        Delete Row
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="h-7 px-2 justify-start text-[11px] text-destructive hover:text-destructive"
                                        onClick={() => editor.chain().focus().deleteColumn().run()}
                                    >
                                        Delete Column
                                    </Button>
                                </div>
                                <div className="pt-2 border-t space-y-1.5">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="h-7 w-full justify-start text-[11px]"
                                        onClick={() => editor.chain().focus().toggleHeaderRow().run()}
                                    >
                                        Toggle Header Row
                                    </Button>
                                    <Button
                                        variant="destructive"
                                        size="sm"
                                        className="h-7 w-full justify-start text-[11px] bg-destructive/90 hover:bg-destructive"
                                        onClick={() => editor.chain().focus().deleteTable().run()}
                                    >
                                        Delete Table
                                    </Button>
                                </div>
                            </div>
                        )}
                    </PopoverContent>
                </Popover>

                {/* Fullscreen Toggle */}
                <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0 ml-auto hover:bg-muted"
                    onClick={() => setIsFullscreen(!isFullscreen)}
                    title={isFullscreen ? "Exit Fullscreen" : "Edit in Fullscreen"}
                    type="button"
                >
                    {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                </Button>
            </div>

            {/* Editor Content Area */}
            <div className={cn(
                "flex-1 overflow-y-auto bg-card",
                isFullscreen ? "p-8 md:p-12 max-h-[calc(100vh-110px)]" : ""
            )}>
                <div className={cn(
                    isFullscreen ? "max-w-4xl mx-auto min-h-[70vh]" : ""
                )}>
                    <EditorContent
                        editor={editor}
                        className={cn(
                            isFullscreen ? "[&_.ProseMirror]:min-h-[calc(100vh-180px)] [&_.ProseMirror]:pb-[300px]" : ""
                        )}
                    />
                </div>
            </div>
        </div>
    )
}
