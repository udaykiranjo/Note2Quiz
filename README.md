# Note2Quiz AI

**Tagline:** *"Your Notes. Your AI Tutor. Your Next-Level Preparation."*

Note2Quiz AI is an AI-powered academic quiz application built with React, TypeScript, Tailwind CSS, Framer Motion, Node.js/Express, Zod, PDF.js, and the Google GenAI SDK (`@google/genai`). Students upload lecture notes (PDF, TXT, Markdown) or full academic syllabi, inspect and edit extracted text, and generate schema-validated, syllabus-grounded quizzes with deterministic grading, explanations, weak-topic identification, and quiz history persistence.

---

## Key Features

- **Intelligent Multi-Document Processing**:
  - Client-side PDF extraction using `pdfjs-dist` + TXT and Markdown readers.
  - Multiple file uploads with per-file metadata (size, page count, character count) and per-file error reporting.
  - Detects scanned/image-only PDFs and displays a clear OCR-not-supported message.
  - Editable combined extracted text preview.
  - Overlapping chunking & cross-unit syllabus sampling so large syllabi cover all units instead of truncating.
- **Secure Real Gemini AI Backend**:
  - `GEMINI_API_KEY` stays strictly on the Express server (`server/.env`) — never bundled into Vite/browser JS.
  - Configurable `GEMINI_MODEL` environment variable.
  - Structured JSON output (`responseMimeType: "application/json"`, `responseSchema`) validated with Zod, exact question-count enforcement, 4-option checks, duplicate rejection, and automatic retry handling.
  - Per-IP rate limiting on `/api/quiz/*` routes.
- **Interactive Quiz & Deterministic Grading**:
  - Keyboard shortcuts (`1–4` or `A–D` to answer, `←` / `→` to navigate), question navigator palette, live timer, and double-submit confirmation dialog.
  - Deterministic scoring using validated answer keys (never delegates grading to an LLM).
  - Topic-wise breakdown, weak-topic flagging, adaptive difficulty recommendations, and LocalStorage history persistence.
- **Extra AI Features (Live AI Mode)**:
  - AI Syllabus Intelligence & Topic Summaries (`POST /api/quiz/summarize`)
  - Single-Question Regeneration (`POST /api/quiz/regenerate`)
  - AI Performance Coach & Wrong-Answer Explanations (`POST /api/quiz/coach`)
- **Clear Demo Mode**:
  - Complete offline workflow with clearly labelled `"Demo Mode — Sample Questions"`, HTTP Fundamentals sample notes, and a 5-unit Computer Networks & Cybersecurity sample syllabus.

---

## Project Structure

```text
note2quiz-ai/
├── client/                 # React + Vite + TypeScript + Tailwind frontend
│   └── src/
│       ├── components/     # Layout, UI primitives, Dropzone, QuizQuestionCard
│       ├── hooks/          # LocalStorage, Theme, Toast notifications
│       ├── pages/          # Dashboard, CreateQuiz, QuizWorkspace, Results, History, Settings
│       ├── services/       # API client, PDF.js extractor, document processor, Demo data
│       ├── types/          # Shared frontend TypeScript definitions
│       ├── utils/          # Deterministic grading, syllabus parser, formatters
│       └── styles/         # Tailwind CSS & custom utilities
├── server/                 # Node.js + Express + TypeScript backend
│   └── src/
│       ├── middleware/     # Rate limiter & safe error handler
│       ├── routes/         # /api/health and /api/quiz/*
│       ├── schemas/        # Zod request & response validation schemas
│       ├── services/       # Google GenAI SDK integration with retries
│       └── utils/          # Environment config & overlapping syllabus chunker
├── samples/                # Ready-to-upload sample academic notes & syllabus
├── .env.example
└── package.json
```

---

## Setup & Running Locally

### 1. Prerequisites
- Node.js 20+ and npm 10+
- A Google Gemini API key (optional — Demo Mode works without an API key)

### 2. Install Dependencies
From the root directory (`note2quiz-ai/`):
```bash
npm run install:all
```

### 3. Configure Backend Environment
Copy `server/.env.example` to `server/.env` and set your Gemini API key and verified model ID:
```env
GEMINI_API_KEY=your_actual_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash
PORT=5000
CLIENT_ORIGIN=http://localhost:5173
```

> **Security Note:** Never put `GEMINI_API_KEY` inside `client/` or prefix it with `VITE_`. Never commit `.env` or `server/.env`.

### 4. Start Frontend & Backend
Run both servers concurrently from the root directory:
```bash
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000` (proxied automatically via `/api`)

### 5. Build & Typecheck
```bash
npm run typecheck
npm run build
```

### 6. Firebase Hosting & Cloud Firestore Deployment
1. Copy `client/.env.example` to `client/.env` and fill in your Firebase project keys (`VITE_FIREBASE_*`) and optional `VITE_GEMINI_API_KEY` for standalone SPA mode.
2. Update `.firebaserc` with your Firebase Project ID (or run `firebase init hosting` and keep `client/dist` as the public directory).
3. Build the production bundle and deploy:
```bash
npm run build
firebase deploy --only hosting
```
`firebase.json` is pre-configured to serve `client/dist` with SPA rewrites to `/index.html`. Completed quizzes are automatically saved to the Firestore `quiz_history` collection whenever `VITE_FIREBASE_API_KEY` and `VITE_FIREBASE_PROJECT_ID` are configured, and skipped gracefully otherwise.

---

## API Endpoints

- `GET /api/health` — Returns backend status, configured model, and whether `GEMINI_API_KEY` is present (`?verify=true` runs a live Gemini connectivity check).
- `POST /api/quiz/generate` — Validates `{ notes, count, difficulty, focusTopic, selectedUnit }` and returns exact-count, Zod-validated MCQs.
- `POST /api/quiz/regenerate` — Generates one fresh non-duplicate MCQ.
- `POST /api/quiz/summarize` — Extracts structured unit summaries and key exam takeaways.
- `POST /api/quiz/coach` — Generates personalized revision plan and wrong-answer explanations.
