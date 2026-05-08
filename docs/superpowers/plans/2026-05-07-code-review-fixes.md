# Code Review Fixes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix 10 issues identified in the code review across 5 files — covering payment security, double-callback bug, error handling, and code style violations.

**Architecture:** All fixes are self-contained within existing files. No new files are created. No new packages are installed. Each task touches exactly one file.

**Tech Stack:** Next.js 15 App Router, React 19, TypeScript, Stripe SDK, SoundTouchJS, lamejs

---

## Files Modified

| File | Issues Fixed |
|---|---|
| `components/PaymentModal.tsx` | loadStripe empty-key guard · fetch async/await rewrite · payment status check |
| `app/api/create-payment-intent/route.ts` | In-memory rate limiting · generic error message |
| `lib/audioEngine.ts` | onEnd double-fire guard · AudioContext cleanup export |
| `lib/tempoZones.ts` | NaN/invalid BPM guard in getZone |
| `lib/mp3Encoder.ts` | Document CommonJS limitation in comment |

---

## Task 1: Fix PaymentModal.tsx (3 issues)

**Files:**
- Modify: `components/PaymentModal.tsx`

### Issue A — loadStripe called with empty string when env var is missing (line 7)

- [ ] **Step 1: Replace the loadStripe call**

Current (line 7):
```ts
const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? '');
```

Replace with:
```ts
const stripePromise = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
  ? loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY)
  : null;
```

Why: `loadStripe('')` silently accepts the empty string, then fails later with a cryptic SDK error. Passing `null` instead causes the Stripe `Elements` provider to render nothing gracefully, and the existing `fetchError` UI will cover the user-facing error.

---

### Issue B — fetch uses .then() chain instead of async/await (lines 75–83)

- [ ] **Step 2: Rewrite the useEffect fetch as async/await**

Current (lines 75–83):
```ts
useEffect(() => {
  fetch('/api/create-payment-intent', { method: 'POST' })
    .then(r => r.json())
    .then(d => {
      if (d.clientSecret) setClientSecret(d.clientSecret);
      else setFetchError(true);
    })
    .catch(() => setFetchError(true));
}, []);
```

Replace with:
```ts
useEffect(() => {
  async function createIntent() {
    try {
      const r = await fetch('/api/create-payment-intent', { method: 'POST' });
      if (!r.ok) throw new Error(`Server error: ${r.status}`);
      const d = await r.json();
      if (d.clientSecret) setClientSecret(d.clientSecret);
      else setFetchError(true);
    } catch {
      setFetchError(true);
    }
  }
  createIntent();
}, []);
```

Why: The `.then()` chain silently swallows HTTP errors (4xx/5xx) because `fetch` only rejects on network failure. The `if (!r.ok)` check catches those. This also matches the project's `async/await` rule.

---

### Issue C — Downloads unlock without verifying payment actually succeeded (lines 27–32)

- [ ] **Step 3: Add payment status check after confirmPayment**

Current (lines 27–32):
```ts
if (result.error) {
  setError(result.error.message ?? 'Payment failed. Please try again.');
  setProcessing(false);
} else {
  onSuccess();
}
```

Replace with:
```ts
if (result.error) {
  setError(result.error.message ?? 'Payment failed. Please try again.');
  setProcessing(false);
} else if (result.paymentIntent?.status === 'succeeded') {
  onSuccess();
} else {
  setError('Payment is still processing. Please wait a moment and try again.');
  setProcessing(false);
}
```

Why: `confirmPayment` can return without an `error` even when the payment is still in `processing` or `requires_capture` state (common with 3D Secure cards). Without this check, downloads could trigger before money is collected.

- [ ] **Step 4: Verify the build still passes**

Run: `npm run build`
Expected: Exits with no TypeScript errors. Fix any type errors before continuing.

- [ ] **Step 5: Commit**

```bash
git add components/PaymentModal.tsx
git commit -m "fix: harden PaymentModal — async fetch, payment status check, loadStripe null guard"
```

---

## Task 2: Fix create-payment-intent route.ts (2 issues)

**Files:**
- Modify: `app/api/create-payment-intent/route.ts`

### Issue A — Raw Stripe error message sent to client (line 23)

### Issue B — No rate limiting on the endpoint

- [ ] **Step 1: Rewrite route.ts with rate limiting and generic error**

Replace the entire file with:
```ts
import Stripe from 'stripe';
import { NextResponse } from 'next/server';

// Simple in-memory rate limit: max 5 requests per IP per minute.
// Resets on server restart — sufficient for V1 single-user product.
const rateMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 60_000;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = rateMap.get(ip);
  if (!entry || now > entry.resetAt) {
    rateMap.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_LIMIT) return false;
  entry.count++;
  return true;
}

export async function POST(req: Request) {
  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';

  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      { error: 'Too many requests. Please try again in a minute.' },
      { status: 429 }
    );
  }

  if (!process.env.STRIPE_SECRET_KEY) {
    return NextResponse.json(
      { error: 'Stripe is not configured. Add STRIPE_SECRET_KEY to .env.local' },
      { status: 500 }
    );
  }

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

  try {
    const paymentIntent = await stripe.paymentIntents.create({
      amount: 199,
      currency: 'usd',
      automatic_payment_methods: { enabled: true },
    });

    return NextResponse.json({ clientSecret: paymentIntent.client_secret });
  } catch (err) {
    console.error('[create-payment-intent]', err);
    return NextResponse.json(
      { error: 'Payment setup failed. Please try again.' },
      { status: 500 }
    );
  }
}
```

Why for rate limiting: Without it, any bot or buggy loop can create thousands of Stripe PaymentIntents from your account, consuming your API quota. 5 per IP per minute is far more than any real user needs.

Why for error message: Stripe errors can include account IDs and config details visible in the browser network tab. Logging server-side and returning a generic message is the right pattern.

- [ ] **Step 2: Verify the build still passes**

Run: `npm run build`
Expected: Exits cleanly. Fix any TypeScript errors before continuing.

- [ ] **Step 3: Commit**

```bash
git add app/api/create-payment-intent/route.ts
git commit -m "fix: add rate limiting and generic error to payment intent route"
```

---

## Task 3: Fix audioEngine.ts (2 issues)

**Files:**
- Modify: `lib/audioEngine.ts`

### Issue A — onEnd callback fires twice on preview timeout

When the 30-second timer fires, `stopPlayback()` disconnects the node, which can also trigger the `samples === 0` callback in the SoundTouch node — so `onEnd` fires from both paths.

### Issue B — AudioContext is never closed / no cleanup export

- [ ] **Step 1: Add a one-shot guard for onEnd in playAt**

In the `playAt` function, add a guard variable after `stopPlayback()` (line 91) and before the SoundTouch setup:

Current (lines 86–142 of playAt):
```ts
export async function playAt(
  buffer: AudioBuffer,
  tempoPercent: number,
  onEnd?: () => void
): Promise<void> {
  stopPlayback();
  // ...
  const node = getWebAudioNode(ctx, filter, (samples: number) => {
    if (samples === 0 && playbackActive) {
      playbackActive = false;
      currentNode = null;
      onEnd?.();
    }
  });
  // ...
  previewTimer = setTimeout(() => {
    stopPlayback();
    onEnd?.();
  }, PREVIEW_LIMIT_MS);
}
```

Replace the `onEnd?.()` references with a one-shot wrapper. Add this right after `stopPlayback()` at the top of `playAt` (after line 91):
```ts
  let endFired = false;
  const fireEnd = () => {
    if (!endFired) {
      endFired = true;
      onEnd?.();
    }
  };
```

Then replace both `onEnd?.()` calls in the function body:
- In the `getWebAudioNode` callback (line 114): change `onEnd?.()` → `fireEnd()`
- In the `previewTimer` callback (line 140): change `onEnd?.()` → `fireEnd()`

- [ ] **Step 2: Add releaseAudioContext export at end of file**

After the `isPlaying` export (line 192), add:
```ts
export async function releaseAudioContext(): Promise<void> {
  if (audioCtx && audioCtx.state !== 'closed') {
    await audioCtx.close();
    audioCtx = null;
  }
}
```

Why: Gives the page component a way to clean up the AudioContext on unmount, preventing the browser's 6-context limit from being hit if the component is mounted/unmounted multiple times (common in React Strict Mode during development).

- [ ] **Step 3: Verify the build still passes**

Run: `npm run build`
Expected: Exits cleanly.

- [ ] **Step 4: Commit**

```bash
git add lib/audioEngine.ts
git commit -m "fix: guard onEnd against double-fire; export releaseAudioContext"
```

---

## Task 4: Fix tempoZones.ts (1 issue)

**Files:**
- Modify: `lib/tempoZones.ts`

### Issue — getZone returns misleading "Too slow" zone for NaN or negative BPM

- [ ] **Step 1: Add a NaN/invalid guard to getZone**

Current (lines 19–21):
```ts
export function getZone(bpm: number): TempoZone {
  return TEMPO_ZONES.find(z => bpm >= z.min && bpm <= z.max) ?? TEMPO_ZONES[0];
}
```

Replace with:
```ts
export function getZone(bpm: number): TempoZone {
  if (!Number.isFinite(bpm) || bpm < 0) return TEMPO_ZONES[0];
  return TEMPO_ZONES.find(z => bpm >= z.min && bpm <= z.max) ?? TEMPO_ZONES[0];
}
```

Why: If `bpm` is `NaN` (e.g., from a divide-by-zero in `effectiveBpm`), `bpm >= z.min` is always false, so `find` returns `undefined`, and the fallback is "Too slow for Shag" — the same red zone shown for a legitimate slow song. The guard makes that explicit and prevents confusing UI states.

- [ ] **Step 2: Verify the build still passes**

Run: `npm run build`
Expected: Exits cleanly.

- [ ] **Step 3: Commit**

```bash
git add lib/tempoZones.ts
git commit -m "fix: guard getZone against NaN and negative BPM values"
```

---

## Task 5: Document mp3Encoder.ts CommonJS limitation (1 issue)

**Files:**
- Modify: `lib/mp3Encoder.ts`

### Issue — CommonJS require() violates project ES module rule, reason not documented

- [ ] **Step 1: Update the comment on lines 1–2**

Current:
```ts
// eslint-disable-next-line @typescript-eslint/no-require-imports
const lamejs = require('lamejs');
```

Replace with:
```ts
// lamejs ships no ESM export — require() is the only import path.
// This is a known limitation (package last published 2017, no @types).
// eslint-disable-next-line @typescript-eslint/no-require-imports
const lamejs = require('lamejs');
```

Why: The comment explains WHY the rule is being broken, which is the project standard for any non-obvious decision. Without it, a future reader (or future you) will think it's a mistake.

- [ ] **Step 2: Verify the build still passes**

Run: `npm run build`
Expected: Exits cleanly.

- [ ] **Step 3: Commit**

```bash
git add lib/mp3Encoder.ts
git commit -m "docs: document why lamejs uses CommonJS require instead of ESM import"
```

---

## Final Check

- [ ] Run `npm run build` one final time to confirm the entire project compiles cleanly
- [ ] Start the dev server (`npm run dev`) and open the app in a browser — verify the UI loads, you can upload a file, and the payment modal opens
- [ ] Confirm no console errors appear on page load
