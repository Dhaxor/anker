import { describe, expect, test } from "bun:test";
import {
  MIN_DAYS_USED,
  REVIEW_REQUESTED_KEY,
  daysUsed,
  maybeRequestStoreReview,
  shouldRequestReview,
  type ReviewDeps,
  type ReviewGateState,
  type ReviewMoment,
} from "./reviewPrompt";
import { isoDay } from "./streak";

const DAY = 86_400_000;
const NOW = new Date(2026, 8, 24, 18, 0, 0).getTime();
const day = (offset: number) => isoDay(NOW - offset * DAY);

/** A pass by someone who practised yesterday: the moment we want. */
const returningPass: ReviewMoment = {
  passed: true,
  activeDays: [day(1), day(0)],
  attemptTimes: [],
  now: NOW,
};

const gate = (over: Partial<ReviewGateState> = {}): boolean =>
  shouldRequestReview({ ...returningPass, alreadyRequested: false, ...over });

describe("daysUsed", () => {
  test("counts today even before anything is recorded", () => {
    expect(daysUsed([], [], NOW)).toBe(1);
  });

  test("does not double-count a day with both practice and an exam", () => {
    expect(daysUsed([day(0), day(2)], [NOW - 2 * DAY + 1000, NOW], NOW)).toBe(2);
  });

  test("an exam-only earlier day still counts as a day of use", () => {
    expect(daysUsed([], [NOW - 3 * DAY], NOW)).toBe(2);
  });
});

describe("shouldRequestReview", () => {
  test("asks after a pass by someone returning on a later day", () => {
    expect(MIN_DAYS_USED).toBe(2);
    expect(gate()).toBe(true);
  });

  test("never after a failed simulation", () => {
    expect(gate({ passed: false })).toBe(false);
  });

  test("never twice", () => {
    expect(gate({ alreadyRequested: true })).toBe(false);
  });

  test("never on the first day of use, however well it went", () => {
    expect(gate({ activeDays: [day(0)], attemptTimes: [NOW - 60_000] })).toBe(false);
    expect(gate({ activeDays: [], attemptTimes: [] })).toBe(false);
  });

  test("a returning user who only sits exams qualifies", () => {
    expect(gate({ activeDays: [], attemptTimes: [NOW - DAY] })).toBe(true);
  });
});

/** In-memory stand-in for AsyncStorage + expo-store-review. */
function fakeDeps(over: Partial<ReviewDeps> = {}) {
  const store = new Map<string, string>();
  const calls = { requests: 0, reads: 0 };
  const deps: ReviewDeps = {
    getItem: async (k) => {
      calls.reads += 1;
      return store.get(k) ?? null;
    },
    setItem: async (k, v) => {
      store.set(k, v);
    },
    isAvailableAsync: async () => true,
    requestReview: async () => {
      calls.requests += 1;
    },
    ...over,
  };
  return { deps, store, calls };
}

describe("maybeRequestStoreReview", () => {
  test("requests once, then never again", async () => {
    const { deps, store, calls } = fakeDeps();
    expect(await maybeRequestStoreReview(returningPass, { deps })).toBe(true);
    expect(store.has(REVIEW_REQUESTED_KEY)).toBe(true);
    expect(await maybeRequestStoreReview(returningPass, { deps })).toBe(false);
    expect(calls.requests).toBe(1);
  });

  test("a failed exam touches neither storage nor the store", async () => {
    const { deps, calls } = fakeDeps();
    expect(await maybeRequestStoreReview({ ...returningPass, passed: false }, { deps })).toBe(false);
    expect(calls.reads).toBe(0);
    expect(calls.requests).toBe(0);
  });

  test("unavailable (web, TestFlight) does not burn the one chance", async () => {
    const { deps, store, calls } = fakeDeps({ isAvailableAsync: async () => false });
    expect(await maybeRequestStoreReview(returningPass, { deps })).toBe(false);
    expect(store.has(REVIEW_REQUESTED_KEY)).toBe(false);
    expect(calls.requests).toBe(0);
  });

  test("skips without setting the flag once the user has moved on", async () => {
    const { deps, store, calls } = fakeDeps();
    const ok = await maybeRequestStoreReview(returningPass, { deps, stillRelevant: () => false });
    expect(ok).toBe(false);
    expect(store.has(REVIEW_REQUESTED_KEY)).toBe(false);
    expect(calls.requests).toBe(0);
  });

  test("storage failures are swallowed", async () => {
    const { deps } = fakeDeps({
      getItem: async () => {
        throw new Error("disk full");
      },
    });
    expect(await maybeRequestStoreReview(returningPass, { deps })).toBe(false);
  });

  test("a throwing store request is swallowed and not retried", async () => {
    let attempts = 0;
    const { deps, store } = fakeDeps({
      requestReview: async () => {
        attempts += 1;
        throw new Error("ERR_STORE_REVIEW_FAILED");
      },
    });
    expect(await maybeRequestStoreReview(returningPass, { deps })).toBe(false);
    expect(store.has(REVIEW_REQUESTED_KEY)).toBe(true);
    expect(await maybeRequestStoreReview(returningPass, { deps })).toBe(false);
    expect(attempts).toBe(1);
  });
});
