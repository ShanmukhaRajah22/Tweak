# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Tweak** is a free AI-powered writing assistant built with Next.js 16 that helps users refine text, improve grammar, and enhance written communication. It leverages the Groq API with the `openai/gpt-oss-120b` model for text processing.

## Development Commands

```bash
# Install dependencies
npm install

# Run development server (opens at http://localhost:3000)
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Run linting
npm run lint
```

## Architecture

### Directory Structure
```
tweak/
├── app/
│   ├── api/refine/route.ts    # POST endpoint for text refinement (rate-limited: 5 req/min)
│   ├── services/aiService.ts  # Groq SDK integration (model: openai/gpt-oss-120b)
│   ├── utils/
│   │   ├── prompt.ts          # System prompts for grammar correction & refinement
│   │   ├── rateLimit.ts       # In-memory IP-based rate limiting
│   │   └── getClientIp.ts     # Client IP extraction
│   ├── globals.css            # Global styles with Tailwind v4
│   ├── layout.tsx             # Root layout with ThemeProvider, Toaster, Space Grotesk font
│   └── page.tsx               # Home page rendering Dashboard + Vercel Analytics
├── components/
│   ├── Dashboard.tsx          # Main client component (text input, selectors, typewriter effect)
│   ├── Navbar.tsx             # Navigation with theme toggle and GitHub link
│   ├── ThemeProvider.tsx      # next-themes wrapper
│   ├── ThemeToggle.tsx        # Dark/light mode toggle
│   ├── ToneSelector.tsx       # Tone dropdown (Professional, Friendly, etc.)
│   ├── TypeSelector.tsx       # Content type dropdown (Email, Blog, Social Media, Essay)
│   ├── LengthSelector.tsx     # Length dropdown (Shorter, Same, Longer)
│   └── ui/                    # shadcn/ui components (Button, Textarea, Select, Spinner, Sonner)
├── lib/utils.ts               # cn() utility for class merging (clsx + tailwind-merge)
├── public/                    # Static assets (og-image.jpg)
├── .env                       # GROQ_API_KEY, NEXT_PUBLIC_APP_URL
├── next.config.ts             # Next.js config (minimal)
├── tsconfig.json              # TypeScript config (bundler moduleResolution, paths @/*)
├── eslint.config.mjs          # ESLint with next/core-web-vitals + next/typescript
└── package.json               # Dependencies & scripts
```

### Key Technical Details

- **Framework:** Next.js 16 (App Router)
- **React:** 19.2.4
- **Styling:** Tailwind CSS v4 (PostCSS), `tw-animate-css` for animations
- **UI:** shadcn/ui components built with `@base-ui/react`
- **AI Provider:** Groq SDK (`groq-sdk`) with model `openai/gpt-oss-120b`
- **API Communication:** Axios for client-side API calls
- **State:** React hooks (useState, useRef, useEffect, useCallback)
- **Theme:** next-themes (default dark, system-aware)
- **Toasts:** sonner
- **Icons:** lucide-react
- **Fonts:** Space Grotesk via next/font/google
- **Analytics:** @vercel/analytics
- **Rate Limiting:** In-memory Map (5 requests/minute per IP)

### API Flow

1. User inputs text in Dashboard, selects options (tone, type, length)
2. Clicks "Correct Grammar" or "Refine" → calls `refineText()` in Dashboard
3. Client builds prompt via `grammarPrompt()` or `refinePrompt()` from `app/utils/prompt.ts`
4. POST to `/api/refine` with `{ prompt }`
5. API route (`app/api/refine/route.ts`):
   - Checks rate limit via `rateLimit(req, 5, 60000)`
   - Calls `refineText(prompt)` from `app/services/aiService.ts`
   - Groq SDK sends to `openai/gpt-oss-120b` model
   - Returns `{ text: string }`
6. Dashboard displays result with typewriter animation effect

### Environment Variables

Required in `.env`:
```
GROQ_API_KEY=your_groq_api_key_here
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### Path Aliases

- `@/*` maps to project root (configured in tsconfig.json)

### Common Development Notes

- Maximum input: 5000 characters
- The app uses `'use client'` directive on Dashboard and components needing interactivity
- Animations use `tw-animate-css` classes (slide-up-fade, slide-down-fade, pulse)
- Rate limiting is in-memory (resets on server restart)
- No test suite currently exists
- No database or persistent storage