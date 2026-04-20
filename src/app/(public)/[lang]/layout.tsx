import { notFound } from "next/navigation"
import { isValidLanguage } from "@/lib/language"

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

    return <>{children}</>
}
