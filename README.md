# Medical Lexicon Generator

A single-page React app that generates IPA (International Phonetic Alphabet) pronunciation lexicons for medical terminology. The output is a `.pls` (Pronunciation Lexicon Specification) XML file compatible with ElevenLabs text-to-speech.

## What it does

1. Paste a list of medical/pharmaceutical terms (one per line)
2. Click **Generate IPA** — the app calls the OpenAI API (GPT-4o) to produce IPA transcriptions
3. Review and edit the results in an interactive table
4. Download or copy the `.pls` XML file for upload to ElevenLabs

## Tech stack

- React 19 + Vite
- Tailwind CSS v4
- OpenAI Chat Completions API (GPT-4o)

## Run locally

```bash
# 1. Clone the repo
git clone <your-repo-url>
cd medical-lexicon-generator

# 2. Install dependencies
npm install

# 3. Set your API key (optional — you can also paste it in the UI)
cp .env.example .env
# Edit .env and add your OpenAI API key (https://platform.openai.com/api-keys)

# 4. Start the dev server
npm run dev
```

The app will be available at `http://localhost:5173`.

## Build for production

```bash
npm run build
```

Output goes to the `dist/` directory. Preview locally with:

```bash
npm run preview
```

## Deploy to Vercel

### Option 1: Vercel CLI

```bash
# Install the Vercel CLI globally (if you haven't already)
npm i -g vercel

# Deploy from the project root
vercel

# Follow the prompts:
#   - Link to existing project or create a new one
#   - Framework preset will be auto-detected as Vite

# Set your API key as an environment variable
vercel env add VITE_OPENAI_API_KEY

# Redeploy to pick up the env variable
vercel --prod
```

### Option 2: Vercel Dashboard

1. Push your repo to GitHub
2. Go to [vercel.com/new](https://vercel.com/new) and import the repository
3. Vercel auto-detects Vite — no build settings to change
4. Add `VITE_OPENAI_API_KEY` under **Settings > Environment Variables**
5. Deploy

## Environment variables

| Variable | Required | Description |
|---|---|---|
| `VITE_OPENAI_API_KEY` | No | OpenAI API key ([get one here](https://platform.openai.com/api-keys)). If not set, the app shows an input field where users can paste their own key at runtime. |

> **Note:** Because this is a client-side app, the `VITE_` prefix exposes the key in the browser bundle. For production use with a shared key, consider adding a backend proxy or serverless function to keep the key server-side.

## License

MIT
