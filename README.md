# ThishVerse

**Decoding the Unknown.**

ThishVerse is a bilingual technology publishing platform built to make technology stories, tutorials, and insights accessible to a wider audience. It provides English and Sinhala editions, a public reading experience, reader interactions, and a role-based content management dashboard.

**Live website:** https://thishverse.com  
**Repository:** https://github.com/thishakyawmh/thishverse

---

## Overview

ThishVerse brings technology content and community features together in one platform. Visitors can discover and read published articles, browse by category or tag, and search for topics. Signed-in readers can interact with posts, while authorised team members manage the publication workflow through a dedicated dashboard.

The application is organised around two experiences:

- **Public platform** — the multilingual website for discovering and reading content.
- **Admin workspace** — tools for creating and managing posts, organising content, moderating comments, and managing users according to role permissions.

## Features

### Public platform

- **Bilingual publishing:** Separate English (`/en`) and Sinhala (`/si`) editions.
- **Article discovery:** Browse the latest and featured articles.
- **Search and filtering:** Find published content by search term, category, or tag.
- **Article pages:** Read formatted content with author details, publication date, and estimated reading time.
- **Image galleries:** Support for cover images and optional post image galleries.
- **Reader engagement:** Authenticated users can like posts and submit comments.
- **Comment moderation:** Comments use pending, approved, and rejected states before publication.
- **Reader profiles:** User profile information is synchronised with the authentication account.
- **Responsive interface:** Layouts and navigation are designed for different screen sizes.
- **Theme support:** Light and dark theme switching.
- **Shareable articles:** Copy article links for sharing.

### Content management workspace

The dashboard is available at `/admin` to users with the required permissions.

- Dashboard statistics for posts, views, likes, comments, pending comments, and users.
- Create, edit, save, and publish articles.
- Manage article metadata, including title, slug, excerpt, language, featured status, cover image, gallery, categories, and tags.
- Organise categories and tags.
- Review, approve, reject, and delete comments.
- View and manage user accounts and roles.
- Role-based navigation and access for administrators and content managers.

### SEO and publishing support

- Page metadata and Open Graph information.
- Canonical URLs and language alternates.
- Dynamically generated XML sitemap at `/sitemap.xml`.
- Robots directives at `/robots.txt`.
- RSS feed at `/rss.xml`.
- Article view tracking with duplicate-view protection per visitor and day.
- Scheduled keep-alive endpoint configured through Vercel Cron.

## Technology stack #

| Area | Technologies |
|---|---|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript |
| UI | React 19, Tailwind CSS 4 |
| Components | Radix UI primitives and custom UI components |
| Icons | Lucide React |
| Backend and database | Supabase, PostgreSQL |
| Authentication | Supabase Auth, Google OAuth |
| Server authentication | `@supabase/ssr` |
| Rich text editing | Tiptap |
| Article rendering | React Markdown, remark-gfm, rehype |
| Theme | next-themes |
| Notifications | Sonner |
| Deployment | Vercel |

## Application structure

A simplified view of the main source directories:

```text
thishverse/
├── public/
│   └── images/                 # Static images and branding
├── scripts/
│   ├── keep-alive.ts           # Keep-alive utility
│   └── setup-admin.ts          # Promote an existing user to admin
├── src/
│   ├── app/
│   │   ├── (admin)/admin/      # Admin dashboard and management pages
│   │   ├── (public)/[lang]/    # English and Sinhala public pages
│   │   ├── api/cron/           # Scheduled keep-alive endpoint
│   │   ├── auth/               # OAuth sign-in and callback routes
│   │   ├── rss.xml/            # RSS feed route
│   │   ├── robots.ts           # Robots metadata
│   │   └── sitemap.ts          # Dynamic sitemap
│   ├── components/             # Shared UI and feature components
│   └── lib/
│       ├── supabase/           # Supabase browser/server clients
│       ├── language.ts         # Supported language configuration
│       ├── types.ts            # Shared TypeScript types
│       └── utils.ts            # Utility functions
├── supabase_schema.sql         # Database functions, policies and trigger
├── package.json
└── vercel.json                 # Vercel Cron configuration
```

## Getting started

### Prerequisites

- Node.js compatible with the installed Next.js version.
- npm.
- A Supabase project.
- A Google Cloud OAuth client configured for Google sign-in.

### 1. Clone the repository

```bash
git clone https://github.com/thishakyawmh/thishverse.git
cd thishverse
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env.local` file in the project root:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Site configuration
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_SITE_NAME=ThishVerse
NEXT_PUBLIC_SITE_DESCRIPTION=Technology stories, explained clearly.

# Optional: used by the admin setup script
ADMIN_EMAIL=admin@example.com

# Optional: protect the keep-alive endpoint, if configured in your deployment
CRON_SECRET=your_cron_secret
```

Use the exact environment variable names expected by the application and deployment. The service-role key is secret: never expose it through a `NEXT_PUBLIC_*` variable, commit it, or use it in browser-side code. Keep `.env.local` out of version control.

### 4. Configure Supabase

1. Create a Supabase project.
2. Set the project URL and anon key in `.env.local`.
3. Configure Google as an authentication provider in Supabase.
4. Add the local and production callback URLs to the relevant Google OAuth and Supabase redirect URL settings. The application callback route is `/auth/callback`.
5. Set up the database tables and relationships required by the application.

The repository includes `supabase_schema.sql` for additional database objects, including post-view tracking, dashboard analytics functions, and the profile creation trigger. Review and run it in the Supabase SQL Editor **after** the core application tables exist. It references tables such as `posts`, `profiles`, `post_likes`, and `comments`; it is not a complete database bootstrap schema on its own.

### 5. Start the development server

```bash
npm run dev
```

Open http://localhost:3000 in your browser.

### 6. Create an administrator

The setup script promotes an existing profile to the `admin` role. First, sign in to the application at least once with the account you intend to make an administrator, then run:

```bash
ADMIN_EMAIL=admin@example.com npx ts-node scripts/setup-admin.ts
```

Alternatively, pass the email as an argument:

```bash
npx ts-node scripts/setup-admin.ts admin@example.com
```

The script requires `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. Run it only in a trusted environment and never expose the service-role key in client-side code.

## Available scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the local development server |
| `npm run build` | Create a production build |
| `npm run start` | Start the production server |
| `npm run lint` | Run the configured Next.js lint command |

## Deployment

The project is configured for deployment on **Vercel**.

1. Import the GitHub repository into Vercel.
2. Configure the required environment variables in the project settings.
3. Ensure the production site URL and OAuth redirect URLs match your deployed domain.
4. Deploy the project and verify the public pages, authentication flow, and admin permissions.
5. The root `vercel.json` configures a daily request to `/api/cron/keep-alive` at 00:00 UTC. Confirm the endpoint's required environment variables and your Vercel plan's Cron availability before relying on it.

## User roles

The application defines three profile roles:

| Role | Intended access |
|---|---|
| `reader` | Read public content and use reader interactions when signed in |
| `content_manager` | Access the dashboard and manage posts |
| `admin` | Administrative dashboard, content organisation, moderation, and user management |

Actual access is enforced by the application's authentication and database policies; do not rely on hiding navigation items alone as a security boundary.

## Important security notes

- Never commit `.env.local`, OAuth secrets, or the Supabase service-role key.
- Keep the service-role key on trusted server-side or administrative scripts only.
- Review Supabase Row Level Security (RLS) policies for every exposed table.
- Restrict administrator privileges to trusted accounts.
- Configure Google OAuth redirect URLs for both local development and production.
- Review the SQL functions in `supabase_schema.sql` before applying them to a production database.

## Contributing

Contributions, suggestions, and issue reports are welcome. For substantial changes, open an issue first to discuss the proposed improvement, then submit a pull request with a clear description of the changes.

## License

No license file is currently included in this repository. Unless a license is added, the project remains under the default copyright restrictions and reuse should not be assumed to be permitted.

---

<p align="center">
  Built to explore, explain, and share the world of technology.
  <br />
  <strong>ThishVerse — Decoding the Unknown.</strong>
</p>
