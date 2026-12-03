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
│   ├── api/refine/route.ts    # POST endpoint for text refinement (rate-limited: 5 req/min, supports streaming)
│   ├── services/aiService.ts  # Groq SDK integration (model: openai/gpt-oss-120b, streaming support)
│   ├── utils/
│   │   ├── prompt.ts          # System prompts for grammar, refine, summarize, translate
│   │   ├── rateLimit.ts       # In-memory IP-based rate limiting
│   │   └── getClientIp.ts     # Client IP extraction
│   ├── globals.css            # Global styles with Tailwind v4
│   ├── layout.tsx             # Root layout with ThemeProvider, Toaster, Space Grotesk font
│   └── page.tsx               # Home page rendering Dashboard + Vercel Analytics
├── components/
│   ├── Dashboard.tsx          # Main client component (text input, selectors, streaming, history, shortcuts)
│   ├── Navbar.tsx             # Navigation with theme toggle and GitHub link
│   ├── ThemeProvider.tsx      # next-themes wrapper
│   ├── ThemeToggle.tsx        # Dark/light mode toggle
│   ├── ToneSelector.tsx       # Tone dropdown (11 options: Professional, Friendly, etc.)
│   ├── TypeSelector.tsx       # Content type dropdown (9 options: Email, Blog, Essay, etc.)
│   ├── LengthSelector.tsx     # Length dropdown (3 options: Shorter, Same, Longer)
│   ├── LanguageSelector.tsx   # Target language dropdown (16 languages for translation)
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
- **API Communication:** Fetch API with ReadableStream for streaming, previously Axios
- **State:** React hooks (useState, useRef, useEffect, useCallback)
- **Theme:** next-themes (default dark, system-aware)
- **Toasts:** sonner
- **Icons:** lucide-react
- **Fonts:** Space Grotesk via next/font/google
- **Analytics:** @vercel/analytics
- **Rate Limiting:** In-memory Map (5 requests/minute per IP)
- **Persistence:** localStorage for history (up to 20 items)
- **Streaming:** Server-Sent Events (SSE) via ReadableStream

### API Flow

1. User inputs text in Dashboard, selects options (tone, type, length, language, mode)
2. Clicks action button (Correct Grammar, Refine, Summarize, Translate) → calls `refineTextWithHistory()`
3. Client builds prompt via prompt functions from `app/utils/prompt.ts`
4. POST to `/api/refine` with `{ prompt, stream: true }`
5. API route (`app/api/refine/route.ts`):
   - Checks rate limit via `rateLimit(req, 5, 60000)`
   - Calls `refineTextStream(prompt)` from `app/services/aiService.ts`
   - Groq SDK streams from `openai/gpt-oss-120b` model
   - Returns ReadableStream with SSE format (`data: { text: "chunk" }\n\n`)
6. Dashboard consumes stream via `fetch().body.getReader()`, updates UI in real-time
7. On completion, saves to history (localStorage)

### New Features (Resume-Worthy)

| Feature | Files Modified | Skills Demonstrated |
|---------|---------------|---------------------|
| **History Panel + localStorage** | Dashboard.tsx | State management, localStorage API, CRUD, data serialization, derived state |
| **Keyboard Shortcuts** | Dashboard.tsx | KeyboardEvent handling, accessibility, UX polish, event delegation |
| **Export/Download** | Dashboard.tsx | Blob API, File API, MIME types, programmatic download (.txt, .md, .json) |
| **Streaming Response** | aiService.ts, route.ts, Dashboard.tsx | ReadableStream, SSE, progressive UI updates, real-time token display |
| **Summarize & Translate Modes** | prompt.ts, Dashboard.tsx, LanguageSelector.tsx | Prompt engineering, API extensibility, type-safe options, conditional UI |

### Environment Variables

Required in `.env`:
```
GROQ_API_KEY=your_groq_api_key_here
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### Path Aliases

- `@/*` maps to project root (configured in tsconfig.json)

### Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Cmd/Ctrl + Enter` | Refine text |
| `Cmd/Ctrl + Shift + Enter` | Correct grammar |
| `Cmd/Ctrl + Shift + C` | Copy result |
| `Cmd/Ctrl + Shift + X` | Clear input |
| `Escape` | Close history / Clear input |

### Common Development Notes

- Maximum input: 5000 characters
- The app uses `'use client'` directive on Dashboard and components needing interactivity
- Animations use `tw-animate-css` classes (slide-up-fade, slide-down-fade, pulse)
- Rate limiting is in-memory (resets on server restart)
- History persists in localStorage (survives refresh, max 20 items)
- Streaming replaces simulated typewriter with true token-by-token display
- No test suite currently exists
- No database or persistent storage (localStorage only)

---

## Architecture Diagram

```mermaid
graph TB
    subgraph Client["Client (Browser)"]
        UI[Dashboard.tsx]
        State[(React State + Refs)]
        History[(localStorage)]
        KB[Keyboard Handler]
    end

    subgraph API["API Layer"]
        Route[/api/refine/route.ts]
        RateLimit[rateLimit.ts]
    end

    subgraph Services["AI Services"]
        AIService[aiService.ts]
        Prompts[prompt.ts]
        Groq[Groq SDK]
    end

    subgraph Model["LLM"]
        GPT[openai/gpt-oss-120b]
    end

    %% User interactions
    UI -->|Input + Options| State
    UI -->|Clicks/Shortcuts| KB
    KB -->|Triggers| State
    
    %% State to API
    State -->|POST {prompt, stream}| Route
    Route -->|Check| RateLimit
    RateLimit -->|Allow/Deny| Route
    
    %% API to AI
    Route -->|Stream/Complete| AIService
    AIService -->|Prompt templates| Prompts
    AIService -->|Chat Completion| Groq
    
    %% Groq to Model
    Groq -->|HTTP Stream| GPT
    GPT -->|Tokens| Groq
    
    %% Response flow
    Groq -->|Async Iterator| AIService
    AIService -->|ReadableStream| Route
    Route -->|SSE Stream| UI
    UI -->|ReadableStream Reader| State
    State -->|Real-time UI| UI
    State -->|On complete| History
    
    %% Persistence
    History -.->|Load on mount| State
    State -.->|Save on change| History

    %% Styling
    UI -.->|Tailwind v4| Style[tw-animate-css]
    UI -.->|Components| UIComponents[shadcn/ui + @base-ui/react]
```

### Data Flow Summary

```
┌─────────────┐     ┌──────────────┐     ┌─────────────┐     ┌──────────────┐
│   User      │────▶│  Dashboard   │────▶│  /api/      │────▶│  Groq SDK    │
│   Input     │     │  (State)     │     │  refine     │     │  (Stream)    │
└─────────────┘     └──────────────┘     └──────────────┘     └──────────────┘
                           │                    │                    │
                           ▼                    ▼                    ▼
                    ┌─────────────┐     ┌──────────────┐     ┌─────────────┐
                    │  localStorage│     │  Rate Limit  │     │  gpt-oss    │
                    │  (History)  │     │  (5/min)     │     │  120b       │
                    └─────────────┘     └──────────────┘     └─────────────┘
                           │                    │                    │
                           └────────────────────┴────────────────────┘
                                              │
                                              ▼
                                     ┌─────────────┐
                                     │  SSE Stream │
                                     │  (Real-time)│
                                     └─────────────┘
                                              │
                                              ▼
                                     ┌─────────────┐
                                     │   History   │
                                     │  (Persist)  │
                                     └─────────────┘
```

### Component Interaction Map

```
Dashboard.tsx (Main Orchestrator)
├── Navbar.tsx
│   └── ThemeToggle.tsx
├── Textarea (Input)
├── Selectors Row
│   ├── TypeSelector.tsx
│   ├── ToneSelector.tsx
│   ├── LengthSelector.tsx
│   └── LanguageSelector.tsx (conditional)
├── Action Buttons
│   ├── Correct Grammar
│   ├── Refine
│   ├── Summarize
│   └── Translate
├── Result Display
│   ├── Streaming Text
│   ├── Copy Button
│   └── Download Button (.txt/.md/.json)
└── History Panel (Collapsible)
    ├── History List (from localStorage)
    └── Clear History Button

Prompt System (app/utils/prompt.ts)
├── grammarPrompt() - Strict grammar fix
├── refinePrompt() - Full refinement + options
├── summarizePrompt() - Summarization + length
└── translatePrompt() - Translation + language + tone

AI Service (app/services/aiService.ts)
├── refineText() - Non-streaming completion
└── refineTextStream() - Streaming completion

API Route (app/api/refine/route.ts)
├── Rate limiting (5 req/min/IP)
├── Non-streaming: JSON response
└── Streaming: ReadableStream + SSE
```