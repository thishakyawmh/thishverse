import type { Metadata } from "next";
import { Google_Sans } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { AuthProvider } from "@/components/auth-provider";
import { Toaster } from "@/components/ui/sonner";
import Script from "next/script";
import NextTopLoader from "nextjs-toploader";
import { getAbsoluteUrl, getMetadataBase, getSiteUrl } from "@/lib/site-url";

const googleSans = Google_Sans({
  variable: "--font-google-sans",
  subsets: ["latin", "sinhala"],
  display: "swap",
  adjustFontFallback: false,
  fallback: ["system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"],
});

export const metadata: Metadata = {
  metadataBase: getMetadataBase(),
  title: {
    default: "ThishVerse - Decoding the Unknown",
    template: "%s | ThishVerse",
  },
  description: "Explore deep dives, explainers, and untold stories across technology, science, business, history, psychology, and culture — Global & Sri Lankan editions.",
  keywords: ["ThishVerse", "technology", "AI", "science", "business", "finance", "psychology", "history", "culture", "explainers", "Sri Lanka"],
  authors: [{ name: "ThishVerse" }],
  creator: "ThishVerse",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: getSiteUrl(),
    siteName: "ThishVerse",
    title: "ThishVerse - Decoding the Unknown",
    description: "Explore deep dives, explainers, and untold stories across technology, science, business, history, psychology, and culture.",
    images: [
      {
        url: "/images/logo.png",
        width: 512,
        height: 512,
        alt: "ThishVerse",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "ThishVerse",
    description: "Decoding the Unknown — Global & Sri Lankan Editions",
    images: ["/images/logo.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: "/images/logo.png",
    shortcut: "/images/logo.png",
    apple: "/images/logo.png",
  },
  other: {
    ...(process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID && {
      "google-adsense-account": process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID,
    }),
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const siteUrl = getSiteUrl();
  const siteGraphJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${siteUrl}/#organization`,
        name: "ThishVerse",
        url: siteUrl,
        logo: {
          "@type": "ImageObject",
          url: getAbsoluteUrl("/images/logo.png"),
        },
        email: "info@thishverse.com",
        sameAs: ["https://www.threads.net/@thishverse"],
        knowsAbout: [
          "Technology & AI",
          "Science & Space",
          "Business & Finance",
          "Mind & Productivity",
          "History & Mysteries",
          "Media & Culture",
          "Health & Wellness",
          "World & Society",
        ],
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: siteUrl,
        name: "ThishVerse",
        description:
          "Explore deep dives, explainers, and untold stories across technology, science, business, history, psychology, and culture.",
        inLanguage: ["en", "si-LK"],
        publisher: {
          "@id": `${siteUrl}/#organization`,
        },
        potentialAction: {
          "@type": "SearchAction",
          target: `${siteUrl}/en/posts?q={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };

  return (
    <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth">
      <head>
        <link
          rel="alternate"
          type="application/rss+xml"
          title="ThishVerse RSS Feed"
          href="/rss.xml"
        />
        <link
          rel="alternate"
          type="text/plain"
          title="ThishVerse LLMs Index"
          href="/llms.txt"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(siteGraphJsonLd) }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                if (localStorage.getItem('theme') === 'dark' || (!localStorage.getItem('theme') && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
                  document.documentElement.classList.add('dark');
                } else {
                  document.documentElement.classList.remove('dark');
                }
              } catch (_) {}
            `,
          }}
        />
        {process.env.NEXT_PUBLIC_ADS_ENABLED === "true" && process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID && (
          <Script
            async
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID}`}
            crossOrigin="anonymous"
            strategy="afterInteractive"
          />
        )}
        {process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID}`}
              strategy="afterInteractive"
            />
            <Script id="google-analytics" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID}', {
                  page_path: window.location.pathname,
                });
              `}
            </Script>
          </>
        )}
      </head>
      <body
        className={`${googleSans.variable} font-sans antialiased`}
      >
        <NextTopLoader
          color="#4f46e5"
          initialPosition={0.08}
          crawlSpeed={200}
          height={3}
          crawl={true}
          showSpinner={false}
          easing="ease"
          speed={200}
          shadow="0 0 10px #4f46e5, 0 0 5px #4f46e5"
        />
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <AuthProvider>
            {children}
            <Toaster position="bottom-right" />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
