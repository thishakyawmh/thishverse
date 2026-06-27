# Post Title (Use a Catchy Title)

> This is a blockquote where you can put a brief highlight, callout, or summary of the blog post. It will render in italics with a side border.

## 🚀 Introduction

Write a compelling introduction to engage the reader. Explain the problem, what they will learn, and why it matters. 

Here is some text with **bold formatting**, *italics*, and some `inline code` to show how different text styles look.

---

## 🛠️ Main Heading (e.g., Setting Up the Environment)

Explain the steps clearly. You can use numbered lists for sequential steps or bullet points.

1. **First Step**: Install the necessary dependencies.
2. **Second Step**: Configure your environment variables.
3. **Third Step**: Run the development server.

### Code Example (Syntax Highlighted)

Here is a code snippet showing TypeScript/React logic:

```typescript
import React from 'react'

interface WelcomeProps {
    name: string
    isNew?: boolean
}

export function WelcomeMessage({ name, isNew = false }: WelcomeProps) {
    return (
        <div className="p-6 rounded-xl bg-card border">
            <h2 className="text-xl font-bold">Hello, {name}!</h2>
            {isNew && <p className="text-sm text-muted-foreground mt-1">Welcome to ThishVerse!</p>}
        </div>
    )
}
```

---

## 📸 Adding Images

Images should be formatted using standard Markdown syntax. The Markdown renderer will automatically convert it to a responsive Next.js `Image` component:

![This is the image caption text, shown below the image](https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=720&q=80)

---

## 📊 Comparison Table

You can create tables using GitHub Flavored Markdown (GFM):

| Feature | Standard Next.js | Next.js with Supabase |
| :--- | :---: | :---: |
| Database | Manual Integration | Built-in via Client/SSR |
| Auth | NextAuth.js / Custom | Supabase Auth (Implicit/OAuth) |
| Realtime | Custom WebSockets | Supabase Realtime |

---

## 📝 Checklists

Use task lists for trackable items:

- [x] Create the database table
- [x] Configure row level security (RLS) policies
- [ ] Add the frontend client call

---

## 💡 Pro Tip

You can embed raw HTML if you need advanced styles (e.g., custom highlights, alerts, or details tags):

<div style="padding: 16px; background-color: rgba(59, 130, 246, 0.1); border-left: 4px solid #3b82f6; border-radius: 4px; margin: 16px 0;">
    <strong>💡 Quick Tip:</strong> Always make sure to enable RLS on your Supabase tables to keep your data secure!
</div>

---

## 🏁 Conclusion

Wrap up the article with a quick summary of what was achieved and maybe suggest next steps or ask the reader to leave a comment down below!
