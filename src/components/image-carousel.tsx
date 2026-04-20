"use client"

import Image from "next/image"
import { useState, useCallback } from "react"
import useEmblaCarousel from "embla-carousel-react"
import { Button } from "@/components/ui/button"
import { ChevronLeft, ChevronRight, X, ImageIcon, Plus } from "lucide-react"
import { cn } from "@/lib/utils"

interface ImageCarouselProps {
    images: string[]
    className?: string
}

export function ImageCarousel({ images, className }: ImageCarouselProps) {
    const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true })
    const [selectedIndex, setSelectedIndex] = useState(0)

    const scrollPrev = useCallback(() => {
        if (emblaApi) emblaApi.scrollPrev()
    }, [emblaApi])

    const scrollNext = useCallback(() => {
        if (emblaApi) emblaApi.scrollNext()
    }, [emblaApi])

    const scrollTo = useCallback((index: number) => {
        if (emblaApi) emblaApi.scrollTo(index)
    }, [emblaApi])

    // Update selected index on scroll
    emblaApi?.on("select", () => {
        setSelectedIndex(emblaApi.selectedScrollSnap())
    })

    if (!images || images.length === 0) {
        return null
    }

    return (
        <div className={cn("relative group", className)}>
            {/* Main Carousel */}
            <div className="overflow-hidden rounded-xl" ref={emblaRef}>
                <div className="flex">
                    {images.map((image, index) => (
                        <div
                            key={index}
                            className="relative flex-[0_0_100%] min-w-0 aspect-[16/9]"
                        >
                            <Image
                                src={image}
                                alt={`Gallery image ${index + 1}`}
                                fill
                                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 80vw, 720px"
                                className="object-cover"
                            />
                        </div>
                    ))}
                </div>
            </div>

            {/* Navigation Arrows */}
            {images.length > 1 && (
                <>
                    <Button
                        variant="secondary"
                        size="icon"
                        className="absolute left-2 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                        onClick={scrollPrev}
                    >
                        <ChevronLeft className="h-5 w-5" />
                    </Button>
                    <Button
                        variant="secondary"
                        size="icon"
                        className="absolute right-2 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                        onClick={scrollNext}
                    >
                        <ChevronRight className="h-5 w-5" />
                    </Button>
                </>
            )}

            {/* Dots Indicator */}
            {images.length > 1 && (
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                    {images.map((_, index) => (
                        <button
                            key={index}
                            className={cn(
                                "w-2 h-2 rounded-full transition-all",
                                index === selectedIndex
                                    ? "bg-white w-6"
                                    : "bg-white/50 hover:bg-white/75"
                            )}
                            onClick={() => scrollTo(index)}
                        />
                    ))}
                </div>
            )}

            {/* Image Counter */}
            <div className="absolute top-3 right-3 bg-black/50 text-white text-xs px-2 py-1 rounded-full">
                {selectedIndex + 1} / {images.length}
            </div>
        </div>
    )
}

// Gallery Editor Component for Admin
interface GalleryEditorProps {
    images: string[]
    onChange: (images: string[]) => void
    maxImages?: number
}

export function GalleryEditor({ images, onChange, maxImages = 5 }: GalleryEditorProps) {
    const [newImageUrl, setNewImageUrl] = useState("")

    const addImage = () => {
        if (!newImageUrl.trim() || images.length >= maxImages) return
        onChange([...images, newImageUrl.trim()])
        setNewImageUrl("")
    }

    const removeImage = (index: number) => {
        onChange(images.filter((_, i) => i !== index))
    }

    const moveImage = (fromIndex: number, direction: "left" | "right") => {
        const toIndex = direction === "left" ? fromIndex - 1 : fromIndex + 1
        if (toIndex < 0 || toIndex >= images.length) return

        const newImages = [...images]
        const [removed] = newImages.splice(fromIndex, 1)
        newImages.splice(toIndex, 0, removed)
        onChange(newImages)
    }

    return (
        <div className="space-y-4">
            {/* Image Grid */}
            {images.length > 0 && (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
                    {images.map((image, index) => (
                        <div
                            key={index}
                            className="relative aspect-video rounded-lg overflow-hidden border bg-muted group"
                        >
                            <Image
                                src={image}
                                alt={`Gallery ${index + 1}`}
                                fill
                                sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 20vw"
                                className="object-cover"
                            />

                            {/* Overlay Controls */}
                            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1">
                                {index > 0 && (
                                    <Button
                                        size="icon"
                                        variant="secondary"
                                        className="h-7 w-7"
                                        onClick={() => moveImage(index, "left")}
                                    >
                                        <ChevronLeft className="h-4 w-4" />
                                    </Button>
                                )}
                                <Button
                                    size="icon"
                                    variant="destructive"
                                    className="h-7 w-7"
                                    onClick={() => removeImage(index)}
                                >
                                    <X className="h-4 w-4" />
                                </Button>
                                {index < images.length - 1 && (
                                    <Button
                                        size="icon"
                                        variant="secondary"
                                        className="h-7 w-7"
                                        onClick={() => moveImage(index, "right")}
                                    >
                                        <ChevronRight className="h-4 w-4" />
                                    </Button>
                                )}
                            </div>

                            {/* Position Badge */}
                            <div className="absolute top-1 left-1 bg-black/50 text-white text-xs px-1.5 py-0.5 rounded">
                                {index + 1}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Add Image Input */}
            {images.length < maxImages && (
                <div className="flex gap-2">
                    <div className="relative flex-1">
                        <ImageIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <input
                            type="url"
                            placeholder="Paste image URL..."
                            value={newImageUrl}
                            onChange={(e) => setNewImageUrl(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addImage())}
                            className="w-full pl-10 pr-4 py-2 border rounded-lg bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                    </div>
                    <Button onClick={addImage} disabled={!newImageUrl.trim()}>
                        <Plus className="h-4 w-4 mr-2" />
                        Add
                    </Button>
                </div>
            )}

            {/* Info */}
            <p className="text-xs text-muted-foreground">
                {images.length} / {maxImages} images added.
                {images.length === 0 && " Add images to create a gallery carousel."}
            </p>
        </div>
    )
}
