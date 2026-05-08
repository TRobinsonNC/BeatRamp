'use client';

import { useEffect, useState } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';

const stripePromise = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
  ? loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY)
  : null;

function CheckoutForm({ onSuccess, onCancel }: { onSuccess: () => void; onCancel: () => void }) {
  const stripe = useStripe();
  const elements = useElements();
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!stripe || !elements) return;

    setProcessing(true);
    setError(null);

    const result = await stripe.confirmPayment({
      elements,
      redirect: 'if_required',
    });

    if (result.error) {
      setError(result.error.message ?? 'Payment failed. Please try again.');
      setProcessing(false);
    } else if (result.paymentIntent?.status === 'succeeded') {
      onSuccess();
    } else if (
      result.paymentIntent?.status === 'processing' ||
      result.paymentIntent?.status === 'requires_action'
    ) {
      setError('Payment is still processing. Please wait and do not close this tab.');
    } else {
      setError('Something unexpected happened. Please contact support.');
      setProcessing(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <div className="bg-dark-base rounded-xl p-4 border border-dark-border">
        <PaymentElement />
      </div>

      {error && (
        <p className="text-red-400 text-sm text-center">{error}</p>
      )}

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onCancel}
          disabled={processing}
          className="flex-1 py-3 rounded-xl border border-dark-border text-gray-400 hover:text-white hover:border-gray-400 transition-all font-bold"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={!stripe || processing}
          className="flex-1 py-3 rounded-xl bg-fuschia text-white font-bold hover:bg-fuschia-mid transition-all disabled:opacity-50"
        >
          {processing ? 'Processing…' : 'Pay $1.99'}
        </button>
      </div>
    </form>
  );
}

interface Props {
  onSuccess: () => void;
  onClose: () => void;
}

export default function PaymentModal({ onSuccess, onClose }: Props) {
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [fetchError, setFetchError] = useState(false);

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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-md bg-dark-card rounded-2xl border border-dark-border p-6 flex flex-col gap-5">
        <div className="text-center">
          <h2 className="text-fuschia font-bold text-2xl">Unlock Your Downloads</h2>
          <p className="text-gray-400 text-sm mt-1">One-time payment — $1.99</p>
          <p className="text-gray-500 text-xs mt-1">All 3 practice speeds · Named MP3 files</p>
        </div>

        <div className="bg-dark-base border border-fuschia rounded-xl px-4 py-2 text-center">
          <p className="text-fuschia text-sm font-bold">⚠️ Do Not Close This Tab</p>
          <p className="text-gray-400 text-xs mt-0.5">Your downloads will trigger automatically after payment</p>
        </div>

        {fetchError ? (
          <div className="text-center">
            <p className="text-red-400 text-sm">Could not connect to payment processor.</p>
            <p className="text-gray-500 text-xs mt-1">Make sure your Stripe keys are set in .env.local</p>
            <button onClick={onClose} className="mt-4 text-gray-400 underline text-sm">Close</button>
          </div>
        ) : !clientSecret ? (
          <div className="text-center py-6">
            <p className="text-gray-400 text-sm animate-pulse">Loading payment form…</p>
          </div>
        ) : (
          <Elements
            stripe={stripePromise}
            options={{
              clientSecret,
              appearance: {
                theme: 'night',
                variables: {
                  colorPrimary: '#ff1eb8',
                  colorBackground: '#08080f',
                  colorText: '#ffffff',
                  borderRadius: '10px',
                },
              },
            }}
          >
            <CheckoutForm onSuccess={onSuccess} onCancel={onClose} />
          </Elements>
        )}
      </div>
    </div>
  );
}
