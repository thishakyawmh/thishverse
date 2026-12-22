/** @type {import('next').NextConfig} */
const nextConfig = {
    images: {
        remotePatterns: [
            {
                protocol: "https",
                hostname: "**"
            }
        ]
    },
    async redirects() {
        return [
            {
                // Canonicalize apex domain requests to www.thishverse.com,
                // except /ads.txt so Google AdSense can read it with HTTP 200 directly on thishverse.com
                source: "/:path((?!ads\\.txt$|_next/).*)",
                has: [
                    {
                        type: "host",
                        value: "thishverse.com",
                    },
                ],
                destination: "https://www.thishverse.com/:path",
                permanent: true,
            },
            {
                // Redirect consolidated legacy tech categories to the unified Technology & AI category
                source: "/:lang(en|si)/category/:slug(cloud-computing|cybersecurity|devops|gadgets|networking|programming|tech-news|web-development)",
                destination: "/:lang/category/technology",
                permanent: true,
            },
        ]
    },
}

export default nextConfig
