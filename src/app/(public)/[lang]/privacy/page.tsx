import type { Metadata } from "next"

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    const { lang } = await params
    const currentLang = lang || "en"
    const path = `/${currentLang}/privacy`

    return {
        title: "Privacy Policy",
        description: "ThishVerse Privacy Policy - How we collect, use, and protect your information.",
        alternates: {
            canonical: path,
            languages: {
                en: "/en/privacy",
                si: "/si/privacy",
                "x-default": "/en/privacy",
            },
        },
        openGraph: {
            title: "Privacy Policy | ThishVerse",
            description: "ThishVerse Privacy Policy - How we collect, use, and protect your information.",
            url: path,
            locale: currentLang === "si" ? "si_LK" : "en_US",
        },
    }
}

export default function PrivacyPage() {
    return (
        <div className="container mx-auto px-6 md:px-8 py-12">
            <div className="max-w-3xl mx-auto prose dark:prose-invert">
                <h1>Privacy Policy</h1>
                <p className="lead">
                    Last updated: December 10, 2026
                </p>

                <h2>Introduction</h2>
                <p>
                    At ThishVerse, we respect your privacy and are committed to protecting your personal data.
                    This privacy policy explains how we collect, use, and safeguard your information when you
                    visit our website.
                </p>

                <h2>Information We Collect</h2>
                <h3>Information you provide</h3>
                <ul>
                    <li><strong>Account Information:</strong> When you sign in with Google, we receive your name, email address, and profile picture.</li>
                    <li><strong>Comments:</strong> When you leave a comment, we store the content along with your user information.</li>
                    <li><strong>Contact Form:</strong> If you contact us, we collect your name, email, and message content.</li>
                </ul>

                <h3>Information collected automatically</h3>
                <ul>
                    <li><strong>Usage Data:</strong> We track page views using anonymous visitor IDs stored in your browser&apos;s local storage.</li>
                    <li><strong>Cookies:</strong> We use essential cookies for authentication and session management.</li>
                </ul>

                <h2>How We Use Your Information</h2>
                <p>We use the information we collect to:</p>
                <ul>
                    <li>Provide and maintain our service</li>
                    <li>Allow you to interact with content (likes, comments)</li>
                    <li>Analyze usage patterns to improve our content</li>
                    <li>Respond to your inquiries</li>
                    <li>Send you updates (only if you opt in)</li>
                </ul>

                <h2>Data Security</h2>
                <p>
                    We implement appropriate security measures to protect your personal information.
                    Your data is stored securely using industry-standard encryption and access controls.
                </p>

                <h2>Third-Party Services</h2>
                <p>We use the following third-party services:</p>
                <ul>
                    <li><strong>Google OAuth:</strong> For authentication</li>
                    <li><strong>Supabase:</strong> For database and authentication services</li>
                    <li><strong>Google Analytics:</strong> For measuring website traffic and understanding reader engagement</li>
                    <li><strong>Google AdSense:</strong> For displaying advertisements</li>
                </ul>

                <h2>Advertising &amp; Cookies (Google AdSense)</h2>
                <p>
                    Third-party vendors, including Google, use cookies to serve ads based on a user&apos;s prior
                    visits to this website or other websites on the internet.
                </p>
                <ul>
                    <li>
                        Google&apos;s use of advertising cookies enables it and its partners to serve ads to you
                        based on your visit to ThishVerse and/or other sites on the internet.
                    </li>
                    <li>
                        You may opt out of personalized advertising by visiting{" "}
                        <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer">
                            Google Ads Settings
                        </a>
                        . Alternatively, you can opt out of third-party vendors&apos; use of cookies for personalized
                        advertising by visiting{" "}
                        <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer">
                            www.aboutads.info
                        </a>
                        .
                    </li>
                    <li>
                        For more details on how Google uses data when you use our site, please review{" "}
                        <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer">
                            How Google uses information from sites or apps that use our services
                        </a>
                        .
                    </li>
                </ul>

                <h2>Your Rights</h2>
                <p>You have the right to:</p>
                <ul>
                    <li>Access your personal data</li>
                    <li>Request correction of your data</li>
                    <li>Request deletion of your data</li>
                    <li>Object to processing of your data</li>
                    <li>Withdraw consent at any time</li>
                </ul>

                <h2>Children&apos;s Privacy</h2>
                <p>
                    Our service is not directed to anyone under the age of 13. We do not knowingly
                    collect personal information from children under 13.
                </p>

                <h2>Changes to This Policy</h2>
                <p>
                    We may update this privacy policy from time to time. We will notify you of any
                    changes by posting the new policy on this page and updating the &quot;Last updated&quot; date.
                </p>

                <h2>Contact Us</h2>
                <p>
                    If you have questions about this privacy policy, please contact us at{" "}
                    <a href="mailto:info@thishverse.com">info@thishverse.com</a>.
                </p>
            </div>
        </div>
    )
}
