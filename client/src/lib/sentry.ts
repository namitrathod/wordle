import * as Sentry from '@sentry/react';

export function initSentry() {
  const dsn = import.meta.env.VITE_SENTRY_DSN;
  if (!dsn) return;

  Sentry.init({
    dsn,
    integrations: [Sentry.browserTracingIntegration()],
    tracesSampleRate: 0.2,
    environment: import.meta.env.MODE,
  });
}

export function trackGuess(guessNumber: number, word: string) {
  Sentry.addBreadcrumb({
    category: 'game',
    message: 'guess_submitted',
    data: { guessNumber, word },
    level: 'info',
  });
}

export function trackGameComplete(won: boolean, guessCount: number, variant: string) {
  Sentry.captureMessage('game_completed', {
    level: 'info',
    tags: { variant, won: String(won) },
    extra: { guessCount },
  });
}

export function trackSessionStart(variant: string) {
  Sentry.setTag('ab_variant', variant);
  Sentry.addBreadcrumb({
    category: 'experiment',
    message: 'session_start',
    data: { variant },
  });
}
