"use client"

import { useState } from "react"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import { CheckCircle2, Mail } from "lucide-react"

export function ContactForm() {
    const [name, setName] = useState("")
    const [email, setEmail] = useState("")
    const [subject, setSubject] = useState("")
    const [message, setMessage] = useState("")
    const [submitted, setSubmitted] = useState(false)

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()

        const mailtoSubject = encodeURIComponent(`[ThishVerse Contact] ${subject.trim()}`)
        const mailtoBody = encodeURIComponent(
            `Name: ${name.trim()}\nEmail: ${email.trim()}\n\n${message.trim()}`
        )
        const mailtoUrl = `mailto:info@thishverse.com?subject=${mailtoSubject}&body=${mailtoBody}`

        window.location.href = mailtoUrl
        setSubmitted(true)
        toast.success("Opening your email client to send your message.")
    }

    if (submitted) {
        return (
            <div className="py-8 text-center space-y-4">
                <div className="mx-auto h-12 w-12 rounded-full bg-emerald-500/10 flex items-center justify-center">
                    <CheckCircle2 className="h-6 w-6 text-emerald-500" />
                </div>
                <h3 className="text-lg font-semibold">Email Draft Ready</h3>
                <p className="text-sm text-muted-foreground max-w-md mx-auto">
                    Your default email client should open with your message addressed to{" "}
                    <a href="mailto:info@thishverse.com" className="text-primary underline">
                        info@thishverse.com
                    </a>
                    . If it didn&apos;t open automatically, you can email us directly.
                </p>
                <div className="flex justify-center gap-3 pt-2">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                            setSubmitted(false)
                            setName("")
                            setEmail("")
                            setSubject("")
                            setMessage("")
                        }}
                    >
                        Send Another Message
                    </Button>
                </div>
            </div>
        )
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label htmlFor="name">Name</Label>
                    <Input
                        id="name"
                        placeholder="Your name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                    />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                        id="email"
                        type="email"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />
                </div>
            </div>

            <div className="space-y-2">
                <Label htmlFor="subject">Subject</Label>
                <Input
                    id="subject"
                    placeholder="What's this about?"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    required
                />
            </div>

            <div className="space-y-2">
                <Label htmlFor="message">Message</Label>
                <Textarea
                    id="message"
                    placeholder="Tell us more..."
                    rows={6}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    required
                />
            </div>

            <Button type="submit" className="w-full sm:w-auto gap-2">
                <Mail className="h-4 w-4" />
                Send Message
            </Button>
        </form>
    )
}

