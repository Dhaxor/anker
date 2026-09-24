// App Store rating prompt: once ever, and only at a moment worth rating.
//
// The moment is a PASSED exam simulation. That is the verdict the whole product
// builds towards, and the one time a candidate feels unambiguously good about
// the app. Asking after a fail would collect the rating from the worst possible
// mood; asking from a button or mid-question is against Apple's guidance.
//
// It is also never on the first day someone uses the app. A pass on day one
// mostly measures what the person already knew, not what Anker did for them.
//
// The gate is pure so it can be tested without React or a store. The native
// calls sit behind `ReviewDeps`, required lazily, so bun can import this file
// without parsing react-native, and web never loads a native module it lacks.

import { isoDay } from "./streak";

export const REVIEW_REQUESTED_KEY = "anker-review-requested-v1";

/** Distinct days of use, counting today, before we may ask. */
export const MIN_DAYS_USED = 2;

/** Let the verdict land on screen before the system sheet covers it. */
export const REVIEW_PROMPT_DELAY_MS = 1500;

export interface ReviewMoment {
  /** the exam simulation that just ended was a pass (17+ of 33) */
  passed: boolean;
  /** ISO days on which the candidate practised (Stats.activeDays) */
  activeDays: readonly string[];
  /** when earlier exam attempts happened (Stats.attempts[].at) */
  attemptTimes: readonly number[];
  now: number;
}

export interface ReviewGateState extends ReviewMoment {
  /** the once-ever flag is already set */
  alreadyRequested: boolean;
}

/**
 * Distinct local days on which the app was used, today included.
 *
 * Exam attempts count as well as practice days: someone who only ever sits
 * simulations is still a returning user.
 */
export function daysUsed(
  activeDays: readonly string[],
  attemptTimes: readonly number[],
  now: number
): number {
  const days = new Set<string>(activeDays);
  for (const at of attemptTimes) days.add(isoDay(at));
  days.add(isoDay(now));
  return days.size;
}

export function shouldRequestReview(state: ReviewGateState): boolean {
  if (state.alreadyRequested) return false;
  if (!state.passed) return false;
  return daysUsed(state.activeDays, state.attemptTimes, state.now) >= MIN_DAYS_USED;
}

export interface ReviewDeps {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  isAvailableAsync: () => Promise<boolean>;
  requestReview: () => Promise<void>;
}

/** AsyncStorage + expo-store-review, required lazily (see file header). */
function nativeDeps(): ReviewDeps | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const AsyncStorage = (
      require("@react-native-async-storage/async-storage") as
        typeof import("@react-native-async-storage/async-storage")
    ).default;
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const StoreReview = require("expo-store-review") as typeof import("expo-store-review");
    return {
      getItem: (key) => AsyncStorage.getItem(key),
      setItem: (key, value) => AsyncStorage.setItem(key, value),
      isAvailableAsync: () => StoreReview.isAvailableAsync(),
      requestReview: () => StoreReview.requestReview(),
    };
  } catch {
    return null;
  }
}

/**
 * Ask for a rating if this moment qualifies. Resolves true only when the
 * system sheet was actually requested.
 *
 * Never throws and never blocks: every failure resolves false. The flag is
 * written BEFORE the request, so even a request that throws is never retried —
 * "at most once" beats "at least once" for a prompt users did not ask for.
 *
 * `stillRelevant` is checked after the async lookups: if the user has already
 * left the result screen or started another exam, we skip rather than cover a
 * question, and the flag stays unset so a later pass can ask instead.
 */
export async function maybeRequestStoreReview(
  moment: ReviewMoment,
  options: { stillRelevant?: () => boolean; deps?: ReviewDeps } = {}
): Promise<boolean> {
  // Cheap exit first: a failed exam or a first-day pass needs no storage I/O.
  if (!shouldRequestReview({ ...moment, alreadyRequested: false })) return false;

  try {
    const deps = options.deps ?? nativeDeps();
    if (!deps) return false;

    const [flag, available] = await Promise.all([
      deps.getItem(REVIEW_REQUESTED_KEY),
      deps.isAvailableAsync(),
    ]);
    // Unavailable (web, TestFlight) must not burn the one chance we get.
    if (!available) return false;
    if (!shouldRequestReview({ ...moment, alreadyRequested: flag !== null })) return false;
    if (options.stillRelevant && !options.stillRelevant()) return false;

    await deps.setItem(REVIEW_REQUESTED_KEY, new Date(moment.now).toISOString());
    await deps.requestReview();
    return true;
  } catch {
    return false;
  }
}
