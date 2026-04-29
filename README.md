# Trend Analyzer — Semantic Intelligence System

AI-powered social media trend detection, clustering, sentiment analysis, and viral prediction — built with React + Vite, powered by Claude AI.

---

## Features

- **Universal CSV support** — works with tweets.csv, Sentiment140, Twitter export, or any custom schema
- **8 dashboard tabs** — Overview, Trends, Topics, Sentiment, Word Cloud, Compare, Viral Predictor, Live Feed
- **Real timeline** — built from actual tweet dates in your dataset
- **Semantic clustering** — Claude AI groups tweets into topic clusters
- **Viral predictor** — validates input, rejects gibberish, predicts engagement
- **Export** — download results as JSON or CSV

---

## Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Start the development server
```bash
npm run dev
```

### 3. Open in browser
```
http://localhost:5173
```

---

## CSV Format Support

| Format | Columns |
|--------|---------|
| tweets.csv | author, content, date_time, number_of_likes, number_of_shares, language |
| Sentiment140 | No headers — polarity, id, date, query, user, text |
| Twitter export | full_text, created_at, user, favorite_count, retweet_count |
| Custom | Any CSV with a `content`, `text`, or `tweet` column |

The app **auto-detects** whether your CSV has headers and finds the right text column automatically.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite |
| Charts | Recharts |
| CSV parsing | PapaParse |
| AI analysis | Claude Sonnet (Anthropic API) |
| Styling | Inline styles (no CSS framework needed) |

---

## Build for Production

```bash
npm run build
```

Output goes to the `dist/` folder. Serve with any static host (Netlify, Vercel, etc.).

---

## Notes

- The Anthropic API key is handled by the Claude.ai artifact environment automatically
- If running outside Claude.ai, add your API key to the fetch headers in `analyzeWithClaude()` and `predictViral()`
- For best results, use datasets with 500+ English tweets
