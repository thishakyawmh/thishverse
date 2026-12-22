"use client"

import { useEffect } from "react"
import { v4 as uuidv4 } from "uuid"

const VISITOR_ID_KEY = "visitor_id"

function getVisitorId(): string {
    if (typeof window === "undefined") return ""

    let visitorId = localStorage.getItem(VISITOR_ID_KEY)

    if (!visitorId) {
        visitorId = uuidv4()
        localStorage.setItem(VISITOR_ID_KEY, visitorId)
    }

    return visitorId
}

interface ViewTrackerProps {
    postId: string
}

export function ViewTracker({ postId }: ViewTrackerProps) {
    useEffect(() => {
        const recordView = async () => {
            const visitorId = getVisitorId()
            if (!visitorId) return

            try {
                const res = await fetch("/api/views", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ postId, visitorId }),
                })
                if (!res.ok) {
                    console.error("Failed to record view:", res.status)
                }
            } catch (error) {
                console.error("Failed to record view:", error)
            }
        }

        // Delay view recording slightly to ensure real page loads
        const timeout = setTimeout(recordView, 1000)
        return () => clearTimeout(timeout)
    }, [postId])

    return null
}
