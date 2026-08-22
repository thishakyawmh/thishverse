"use client"

import { useTheme } from "next-themes"
import { Button } from "@/components/ui/button"
import { Moon, Sun } from "lucide-react"

export function ThemeToggle() {
    const { setTheme, resolvedTheme } = useTheme()

    const toggleTheme = () => {
        if (resolvedTheme) {
            setTheme(resolvedTheme === "dark" ? "light" : "dark")
        } else {
            // Fallback for safety if resolvedTheme isn't ready
            const isDark = typeof window !== "undefined" && document.documentElement.classList.contains("dark")
            setTheme(isDark ? "light" : "dark")
        }
    }

    return (
        <Button
            onClick={toggleTheme}
            variant="ghost"
            size="icon"
            className="h-9 w-9 rounded-full hover:bg-muted transition-all duration-300 relative"
        >
            <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
            <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
            <span className="sr-only">Toggle theme</span>
        </Button>
    )
}

