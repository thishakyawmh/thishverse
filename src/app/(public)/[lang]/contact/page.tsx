import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ContactForm } from "@/components/contact-form"
import { Mail, MessageSquare, MapPin } from "lucide-react"
import type { Metadata } from "next"

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    const { lang } = await params
    const currentLang = lang || "en"
    const path = `/${currentLang}/contact`

    return {
        title: "Contact",
        description: "Get in touch with the ThishVerse team. We'd love to hear from you!",
        alternates: {
            canonical: path,
            languages: {
                en: "/en/contact",
                si: "/si/contact",
                "x-default": "/en/contact",
            },
        },
        openGraph: {
            title: "Contact | ThishVerse",
            description: "Get in touch with the ThishVerse team. We'd love to hear from you!",
            url: path,
            locale: currentLang === "si" ? "si_LK" : "en_US",
        },
    }
}

export default function ContactPage() {
    return (
        <div className="container mx-auto px-6 md:px-8 py-12">
            <div className="max-w-4xl mx-auto">
                {/* Header.. */}
                <div className="text-center mb-12">
                    <h1 className="text-4xl font-bold mb-4">Contact Us</h1>
                    <p className="text-xl text-muted-foreground">
                        Have questions or feedback? We&apos;d love to hear from you.
                    </p>
                </div>

                <div className="grid md:grid-cols-3 gap-8">
                    {/* Contact Info */}
                    <div className="space-y-6">
                        <Card>
                            <CardContent className="p-6 flex items-start gap-4">
                                <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                                    <Mail className="h-5 w-5 text-primary" />
                                </div>
                                <div>
                                    <h3 className="font-semibold mb-1">Email</h3>
                                    <p className="text-sm text-muted-foreground">
                                        info@thishverse.com
                                    </p>
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardContent className="p-6 flex items-start gap-4">
                                <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                                    <MessageSquare className="h-5 w-5 text-primary" />
                                </div>
                                <div>
                                    <h3 className="font-semibold mb-1">Social</h3>
                                    <p className="text-sm text-muted-foreground">
                                        @thishverse on Threads
                                    </p>
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardContent className="p-6 flex items-start gap-4">
                                <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                                    <MapPin className="h-5 w-5 text-primary" />
                                </div>
                                <div>
                                    <h3 className="font-semibold mb-1">Location</h3>
                                    <p className="text-sm text-muted-foreground">
                                        Sri Lanka & Global
                                    </p>
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Contact Form */}
                    <Card className="md:col-span-2">
                        <CardHeader>
                            <CardTitle>Send us a message</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <ContactForm />
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    )
}
