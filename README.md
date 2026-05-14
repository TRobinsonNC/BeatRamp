# BeatRamp

Practice your music at any tempo — with pitch preserved.

BeatRamp lets dancers, athletes, and musicians upload a song, dial in up to 3 practice speeds, preview each one, and download them as separate MP3 files. All audio processing runs in the browser — your music is never sent to a server.

---

## What It Does

1. **Upload** an MP3, WAV, FLAC, or M4A file
2. **See your BPM** — auto-detected from the uploaded file
3. **Set your tempo** — slider from 80% to 120% of original speed
4. **Preview** — hear time-stretched audio in the browser before committing
5. **Lock in 3 speeds** — save up to 3 speed selections per session
6. **Download** — exports each selection as a named MP3 (`SongName_-6%.mp3`)

---

## Tech Stack

- **Framework**: Next.js 15 (App Router) + React 19 + TypeScript
- **Styling**: Tailwind CSS v4
- **Time-stretching**: SoundTouchJS (pitch-preserved tempo change)
- **MP3 encoding**: lamejs (client-side, no server)
- **BPM detection**: music-tempo
- **Payments**: Stripe

---

## Local Development

### Prerequisites

- Node.js v20+
- npm

### Setup

```bash
# Install dependencies
npm install

# Copy environment variables template
cp .env.local.example .env.local
# Fill in your Stripe keys in .env.local

# Start the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment Variables

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Stripe publishable key (starts with `pk_`) |
| `STRIPE_SECRET_KEY` | Stripe secret key (starts with `sk_`) |

### Scripts

```bash
npm run dev        # Development server with hot reload
npm run build      # Production build
npm run start      # Run production build locally
npm run lint       # ESLint
npm test           # Vitest unit tests
```

---

## Project Structure

```
app/
├── page.tsx              # Main app page
├── layout.tsx            # Root layout
└── api/
    └── payment-intent/   # Stripe payment intent endpoint

components/
├── AudioUploader.tsx     # Drag-and-drop file upload
├── TempoControls.tsx     # Slider + presets + numeric input
├── SpeedSlots.tsx        # 3 speed selection slots
├── DownloadPanel.tsx     # Download all button + progress
└── PaymentModal.tsx      # Stripe checkout overlay

lib/
├── audioEngine.ts        # SoundTouchJS time-stretch + playback
├── mp3Encoder.ts         # lamejs MP3 encoding + file naming
├── bpmDetector.ts        # BPM detection
```

---

## Pricing

- **One session**: $1.99 — upload one song, download up to 3 speed variations
- **Monthly**: $6.99/month — unlimited songs and sessions

---

## Privacy

All audio processing happens locally in your browser using the Web Audio API. Your music files are never uploaded to any server.
