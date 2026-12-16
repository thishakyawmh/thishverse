import { notFound } from "next/navigation"
import { isValidLanguage } from "@/lib/language"
import { LANGUAGE_CONFIG } from "@/lib/language"
import type { Metadata } from "next"

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    const { lang } = await params
    const config = LANGUAGE_CONFIG[isValidLanguage(lang) ? lang : "en"]
    return { description: config.description }
}

export function generateStaticParams() {
    return [{ lang: "en" }, { lang: "si" }]
}

export default async function LangLayout({
    children,
    params,
}: {
    children: React.ReactNode
    params: Promise<{ lang: string }>
}) {
    const { lang } = await params

    if (!isValidLanguage(lang)) {
        notFound()
    }

    return <div lang={lang}>{children}</div>
}
