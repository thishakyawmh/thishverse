import Image from "next/image"
import Link from "next/link"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Users, Globe, Lightbulb, Heart, Code, Cpu } from "lucide-react"
import type { Metadata } from "next"

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    const { lang } = await params
    const currentLang = lang || "en"
    const path = `/${currentLang}/about`

    return {
        title: "About",
        description: "Learn more about ThishVerse — decoding ideas across technology, science, business, history, and culture in English and Sinhala.",
        alternates: {
            canonical: path,
            languages: {
                en: "/en/about",
                si: "/si/about",
                "x-default": "/en/about",
            },
        },
        openGraph: {
            title: "About | ThishVerse",
            description: "Learn more about ThishVerse — decoding ideas across technology, science, business, history, and culture in English and Sinhala.",
            url: path,
            locale: currentLang === "si" ? "si_LK" : "en_US",
        },
    }
}

const values = [
    {
        icon: Lightbulb,
        title: "Clarity First",
        description: "We believe complex ideas in any field can be explained simply without losing depth or accuracy.",
    },
    {
        icon: Globe,
        title: "Bilingual Content",
        description: "We serve both global and Sri Lankan audiences with content in English and Sinhala.",
    },
    {
        icon: Users,
        title: "Community Driven",
        description: "Our readers shape what we cover. We listen, learn, and grow together.",
    },
    {
        icon: Heart,
        title: "Curiosity Driven",
        description: "We explore ideas across disciplines with genuine curiosity and turn dense subjects into clear stories.",
    },
]

export default async function AboutPage({ params }: { params: Promise<{ lang: string }> }) {
    const { lang } = await params
    return (
        <div className="container mx-auto px-8 py-12 wrap-break-word">
            <div className="max-w-3xl mx-auto">
                {/* Header */}
                <div className="text-center mb-12">
                    <div className="flex justify-center mb-6">
                        <div className="relative h-20 w-20 flex items-center justify-center transition-transform hover:scale-110">
                            <Image
                                src="/images/logo.png"
                                alt="ThishVerse Logo"
                                width={80}
                                height={80}
                                className="object-contain"
                                style={{ height: 'auto' }}
                            />
                        </div>
                    </div>
                    <h1 className="text-3xl sm:text-4xl font-black tracking-tighter mb-4 uppercase wrap-break-word" style={{ fontFamily: 'var(--font-google-sans), sans-serif' }}>
                        About <span className="gradient-text">ThishVerse</span>
                    </h1>
                    <p className="text-xl text-muted-foreground font-medium italic opacity-70">
                        Decoding the Unknown.
                    </p>
                </div>

                {/* Mission */}
                <Card className="mb-12 overflow-hidden border-none shadow-2xl shadow-primary/5">
                    <div className="h-1.5 bg-linear-to-r from-primary via-purple-500 to-accent" />
                    <CardContent className="p-10 bg-card/50 backdrop-blur-sm">
                        <h2 className="text-2xl font-black mb-4 tracking-tight uppercase">Our Mission</h2>
                        <p className="text-muted-foreground text-lg leading-relaxed font-medium">
                            ThishVerse was founded with a simple mission: to decode complex ideas and make deep knowledge
                            accessible to everyone, everywhere. From artificial intelligence and space exploration to
                            economics, history, psychology, and film breakdowns, our team crafts content in both English
                            and Sinhala — bridging global perspectives with the Sri Lankan community.
                        </p>
                    </CardContent>
                </Card>

                {/* Language Sections */}
                <div className="grid sm:grid-cols-2 gap-6 mb-12">
                    <Card className="overflow-hidden border-none bg-muted/30">
                        <CardContent className="p-6">
                            <div className="flex items-center gap-3 mb-4">
                                <span className="text-2xl">🌍</span>
                                <div>
                                    <h3 className="font-black uppercase tracking-tight">English Edition</h3>
                                    <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground opacity-60">Global Audience</p>
                                </div>
                            </div>
                            <p className="text-sm text-muted-foreground font-medium leading-relaxed">
                                Deep dives, clear explainers, and analytical stories across diverse fields for a curious worldwide audience.
                            </p>
                        </CardContent>
                    </Card>
                    <Card className="overflow-hidden border-none bg-muted/30">
                        <CardContent className="p-6">
                            <div className="flex items-center gap-3 mb-4">
                                <span className="text-2xl">🇱🇰</span>
                                <div>
                                    <h3 className="font-black uppercase tracking-tight">සිංහල Edition</h3>
                                    <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground opacity-60">Sri Lankan Readers</p>
                                </div>
                            </div>
                            <p className="text-sm text-muted-foreground font-medium leading-relaxed">
                                Thoughtful guides, explainers, and stories in Sinhala, crafted for the Sri Lankan community.
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* Values */}
                <div className="mb-12">
                    <h2 className="text-2xl font-black mb-8 text-center uppercase tracking-tight">Our Core Values</h2>
                    <div className="grid sm:grid-cols-2 gap-6">
                        {values.map((value) => (
                            <Card key={value.title} className="group hover:bg-muted/50 transition-all border-none bg-card shadow-lg shadow-black/5">
                                <CardContent className="p-8">
                                    <div className="h-12 w-12 rounded-2xl bg-linear-to-br from-primary/10 to-accent/10 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                                        <value.icon className="h-6 w-6 text-primary" />
                                    </div>
                                    <h3 className="font-black text-lg mb-2 uppercase tracking-tight">{value.title}</h3>
                                    <p className="text-muted-foreground text-sm font-medium leading-relaxed">{value.description}</p>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </div>

                <Separator className="my-16 opacity-30" />

                {/* What We Cover */}
                <div className="mb-12">
                    <h2 className="text-2xl font-black mb-8 uppercase tracking-tight">What We Cover</h2>
                    <div className="prose dark:prose-invert max-w-none">
                        <ul className="grid sm:grid-cols-2 gap-y-4 gap-x-8 list-none p-0 text-muted-foreground font-medium">
                            <li className="flex items-center gap-3"><span className="h-1.5 w-1.5 rounded-full bg-primary" /> <strong>Technology &amp; AI</strong></li>
                            <li className="flex items-center gap-3"><span className="h-1.5 w-1.5 rounded-full bg-primary" /> <strong>Science &amp; Space</strong></li>
                            <li className="flex items-center gap-3"><span className="h-1.5 w-1.5 rounded-full bg-primary" /> <strong>Business &amp; Finance</strong></li>
                            <li className="flex items-center gap-3"><span className="h-1.5 w-1.5 rounded-full bg-primary" /> <strong>Mind &amp; Productivity</strong></li>
                            <li className="flex items-center gap-3"><span className="h-1.5 w-1.5 rounded-full bg-primary" /> <strong>History &amp; Mysteries</strong></li>
                            <li className="flex items-center gap-3"><span className="h-1.5 w-1.5 rounded-full bg-primary" /> <strong>Media &amp; Culture</strong></li>
                            <li className="flex items-center gap-3"><span className="h-1.5 w-1.5 rounded-full bg-primary" /> <strong>Health &amp; Wellness</strong></li>
                            <li className="flex items-center gap-3"><span className="h-1.5 w-1.5 rounded-full bg-primary" /> <strong>World &amp; Society</strong></li>
                        </ul>
                    </div>
                </div>

                <Separator className="my-16 opacity-30" />

                {/* Contact CTA */}
                <div className="text-center bg-linear-to-br from-primary/5 to-accent/5 p-12 rounded-3xl border border-primary/10">
                    <h2 className="text-3xl font-black mb-4 uppercase tracking-tighter">Get In Touch</h2>
                    <p className="text-muted-foreground mb-8 max-w-md mx-auto font-medium">
                        Have a story idea, feedback, or just want to say hello? We&apos;d love to hear from you.
                    </p>
                    <Link
                        href={`/${lang}/contact`}
                        className="inline-flex items-center justify-center rounded-full bg-primary text-primary-foreground px-10 py-4 text-sm font-black uppercase tracking-widest transition-all hover:scale-105 shadow-xl shadow-primary/20"
                    >
                        Contact Us
                    </Link>
                </div>
            </div>
        </div>
    )
}
