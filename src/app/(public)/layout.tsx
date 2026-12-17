import { Navbar } from "@/components/navbar"
import { Footer } from "@/components/footer"
import { AuthProvider } from "@/components/auth-provider"
import { GoogleOneTap } from "@/components/google-one-tap"

export default function PublicLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <AuthProvider>
            <GoogleOneTap />
            <div className="flex min-h-screen flex-col">
                <Navbar />
                <main className="flex-1">{children}</main>
                <Footer />
            </div>
        </AuthProvider>
    )
}
