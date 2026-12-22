import type { Metadata } from "next"

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    const { lang } = await params
    const currentLang = lang || "en"
    const path = `/${currentLang}/terms`

    return {
        title: "Terms of Service",
        description: "ThishVerse Terms of Service - The rules and guidelines for using our platform.",
        alternates: {
            canonical: path,
            languages: {
                en: "/en/terms",
                si: "/si/terms",
                "x-default": "/en/terms",
            },
        },
        openGraph: {
            title: "Terms of Service | ThishVerse",
            description: "ThishVerse Terms of Service - The rules and guidelines for using our platform.",
            url: path,
            locale: currentLang === "si" ? "si_LK" : "en_US",
        },
    }
}

export default function TermsPage() {
    return (
        <div className="container mx-auto px-8 py-12">
            <div className="max-w-3xl mx-auto prose dark:prose-invert">
                <h1>Terms of Service</h1>
                <p className="lead">
                    Last updated: {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                </p>

                <h2>1. Acceptance of Terms</h2>
                <p>
                    By accessing and using ThishVerse, you accept and agree to be bound by these
                    Terms of Service. If you do not agree to these terms, please do not use our service.
                </p>

                <h2>2. Description of Service</h2>
                <p>
                    ThishVerse is a bilingual publication and blog platform covering technology, science,
                    business, history, culture, health, and world affairs. Users can read content,
                    create accounts, like posts, and leave comments.
                </p>

                <h2>3. User Accounts</h2>
                <ul>
                    <li>You must sign in with a valid Google account to interact with content.</li>
                    <li>You are responsible for maintaining the security of your account.</li>
                    <li>You must not share your account or impersonate others.</li>
                    <li>We reserve the right to suspend or terminate accounts that violate these terms.</li>
                </ul>

                <h2>4. User Content</h2>
                <h3>Comments</h3>
                <ul>
                    <li>You retain ownership of your comments.</li>
                    <li>By posting, you grant us a license to display your content on our platform.</li>
                    <li>Comments are subject to moderation and may be removed if they violate our guidelines.</li>
                </ul>

                <h3>Prohibited Content</h3>
                <p>You may not post content that:</p>
                <ul>
                    <li>Is illegal, harmful, threatening, abusive, or harassing</li>
                    <li>Infringes on intellectual property rights</li>
                    <li>Contains spam, advertising, or promotional material</li>
                    <li>Impersonates any person or entity</li>
                    <li>Contains malware or malicious code</li>
                </ul>

                <h2>5. Intellectual Property</h2>
                <p>
                    All content on ThishVerse, including articles, graphics, and code examples,
                    is protected by copyright. You may not reproduce, distribute, or create derivative
                    works without our express permission.
                </p>

                <h2>6. Disclaimers</h2>
                <ul>
                    <li>Content is provided &quot;as is&quot; without warranties of any kind.</li>
                    <li>We do not guarantee the accuracy or completeness of information.</li>
                    <li>Code examples are provided for educational purposes and may require modification.</li>
                    <li>We are not responsible for third-party links or content.</li>
                </ul>

                <h2>7. Limitation of Liability</h2>
                <p>
                    ThishVerse and its team shall not be liable for any indirect, incidental,
                    special, consequential, or punitive damages resulting from your use of the service.
                </p>

                <h2>8. Modifications</h2>
                <p>
                    We reserve the right to modify these terms at any time. Changes will be effective
                    immediately upon posting. Continued use of the service after changes constitutes
                    acceptance of the new terms.
                </p>

                <h2>9. Governing Law</h2>
                <p>
                    These terms shall be governed by and construed in accordance with applicable laws,
                    without regard to conflict of law principles.
                </p>

                <h2>10. Contact</h2>
                <p>
                    For questions about these Terms of Service, please contact us at{" "}
                    <a href="mailto:info@thishverse.com">info@thishverse.com</a>.
                </p>
            </div>
        </div>
    )
}
