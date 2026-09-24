// App Store rating prompt: once ever, and only at a moment worth rating.
//
// Two moments qualify, sharing one once-ever flag:
//
// - "exam": a PASSED exam simulation. That is the verdict the whole product
//   builds towards, and the one time a candidate feels unambiguously good
//   about the app. Never on the first day of use: a pass on day one mostly
//   measures what the person already knew, not what Anker did for them.
// - "practice": a strong practice session (10+ answered, 70%+ right) by
//   someone on their third day of use or later. Free users get a single
//   exam, often sat on day one, so without this they would never be asked.
//   Three days — one more than the exam — because a good session is a
//   smaller win than a pass and should come with more evidence of a habit.
//
// Asking after a fail would collect the rating from the worst possible mood;
// asking from a button or mid-question is against Apple's guidance.
//
// The gate is pure so it can be tested without React or a store. The native
// calls sit behind `ReviewDeps`, required lazily, so bun can import this file
// without parsing react-native, and web never loads a native module it lacks.

import { isoDay } from "./streak";

export const REVIEW_REQUESTED_KEY = "anker-review-requested-v1";

/** Distinct days of use, counting today, before a passed exam may ask. */
export const EXAM_MIN_DAYS_USED = 2;
/** Distinct days of use, counting today, before a practice session may ask. */
export const PRACTICE_MIN_DAYS_USED = 3;
/** Answered questions in the session just finished. */
export const PRACTICE_MIN_ANSWERED = 10;
/** Session accuracy, in whole percent, compared exactly (no float rounding). */
export const PRACTICE_MIN_ACCURACY_PCT = 70;

/** Let the result land on screen before the system sheet covers it. */
export const REVIEW_PROMPT_DELAY_MS = 1500;

interface UsageHistory {
  /** ISO days on which the candidate practised (Stats.activeDays) */
  activeDays: readonly string[];
  /** when exam attempts happened (Stats.attempts[].at) */
  attemptTimes: readonly number[];
  now: number;
}

export interface ExamMoment extends UsageHistory {
  kind: "exam";
  /** the exam simulation that just ended was a pass (17+ of 33) */
  passed: boolean;
}

export interface PracticeMoment extends UsageHistory {
  kind: "practice";
  /** questions answered in the session that just ended */
  answered: number;
  /** of those, answered correctly */
  correct: number;
}

export type ReviewMoment = ExamMoment | PracticeMoment;

export type ReviewGateState = ReviewMoment & {
  /** the once-ever flag is already set */
  alreadyRequested: boolean;
};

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

/** 10+ answered with 70%+ right, in integer maths so 7/10 is exactly 70%. */
export function isStrongSession(answered: number, correct: number): boolean {
  if (answered < PRACTICE_MIN_ANSWERED) return false;
  return correct * 100 >= answered * PRACTICE_MIN_ACCURACY_PCT;
}

export function shouldRequestReview(state: ReviewGateState): boolean {
  if (state.alreadyRequested) return false;
  const days = daysUsed(state.activeDays, state.attemptTimes, state.now);
  switch (state.kind) {
    case "exam":
      return state.passed && days >= EXAM_MIN_DAYS_USED;
    case "practice":
      return isStrongSession(state.answered, state.correct) && days >= PRACTICE_MIN_DAYS_USED;
  }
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
 * question, and the flag stays unset so a later moment can ask instead.
 */
export async function maybeRequestStoreReview(
  moment: ReviewMoment,
  options: { stillRelevant?: () => boolean; deps?: ReviewDeps } = {}
): Promise<boolean> {
  // Cheap exit first: a moment that does not qualify needs no storage I/O.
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
