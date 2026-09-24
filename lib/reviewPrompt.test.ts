import { describe, expect, test } from "bun:test";
import {
  EXAM_MIN_DAYS_USED,
  PRACTICE_MIN_ACCURACY_PCT,
  PRACTICE_MIN_ANSWERED,
  PRACTICE_MIN_DAYS_USED,
  REVIEW_REQUESTED_KEY,
  daysUsed,
  isStrongSession,
  maybeRequestStoreReview,
  shouldRequestReview,
  type ExamMoment,
  type PracticeMoment,
  type ReviewDeps,
} from "./reviewPrompt";
import { isoDay } from "./streak";

const DAY = 86_400_000;
const NOW = new Date(2026, 8, 24, 18, 0, 0).getTime();
const day = (offset: number) => isoDay(NOW - offset * DAY);

/** A pass by someone who practised yesterday: the moment we want. */
const returningPass: ExamMoment = {
  kind: "exam",
  passed: true,
  activeDays: [day(1), day(0)],
  attemptTimes: [],
  now: NOW,
};

/** Exactly on every practice threshold: 3 days, 10 answered, 7/10 = 70%. */
const strongSession: PracticeMoment = {
  kind: "practice",
  answered: 10,
  correct: 7,
  activeDays: [day(2), day(1), day(0)],
  attemptTimes: [],
  now: NOW,
};

const examGate = (over: Partial<ExamMoment> & { alreadyRequested?: boolean } = {}): boolean =>
  shouldRequestReview({ ...returningPass, alreadyRequested: false, ...over });

const practiceGate = (
  over: Partial<PracticeMoment> & { alreadyRequested?: boolean } = {}
): boolean => shouldRequestReview({ ...strongSession, alreadyRequested: false, ...over });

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

describe("shouldRequestReview — exam", () => {
  test("asks after a pass by someone returning on a later day", () => {
    expect(EXAM_MIN_DAYS_USED).toBe(2);
    expect(examGate()).toBe(true);
  });

  test("never after a failed simulation", () => {
    expect(examGate({ passed: false })).toBe(false);
  });

  test("never twice", () => {
    expect(examGate({ alreadyRequested: true })).toBe(false);
  });

  test("never on the first day of use, however well it went", () => {
    expect(examGate({ activeDays: [day(0)], attemptTimes: [NOW - 60_000] })).toBe(false);
    expect(examGate({ activeDays: [], attemptTimes: [] })).toBe(false);
  });

  test("a returning user who only sits exams qualifies", () => {
    expect(examGate({ activeDays: [], attemptTimes: [NOW - DAY] })).toBe(true);
  });
});

describe("isStrongSession", () => {
  test("thresholds are the agreed ones", () => {
    expect(PRACTICE_MIN_ANSWERED).toBe(10);
    expect(PRACTICE_MIN_ACCURACY_PCT).toBe(70);
  });

  test("70% is exact, not subject to float rounding", () => {
    expect(isStrongSession(10, 7)).toBe(true);
    expect(isStrongSession(100, 70)).toBe(true);
    expect(isStrongSession(100, 69)).toBe(false);
    expect(isStrongSession(13, 9)).toBe(false); // 69.2%
  });

  test("the usual 12-question session: 9 right is strong, 8 is not", () => {
    expect(isStrongSession(12, 9)).toBe(true);
    expect(isStrongSession(12, 8)).toBe(false);
  });

  test("a short session never counts, even when perfect", () => {
    expect(isStrongSession(9, 9)).toBe(false);
    expect(isStrongSession(0, 0)).toBe(false);
  });
});

describe("shouldRequestReview — practice", () => {
  test("fires at exactly 3 days, 10 answered, 70% right", () => {
    expect(PRACTICE_MIN_DAYS_USED).toBe(3);
    expect(practiceGate()).toBe(true);
  });

  test("not on the second day of use", () => {
    expect(practiceGate({ activeDays: [day(1), day(0)] })).toBe(false);
  });

  test("not at 69%", () => {
    expect(practiceGate({ answered: 100, correct: 69 })).toBe(false);
  });

  test("not with only 9 answered, even all right", () => {
    expect(practiceGate({ answered: 9, correct: 9 })).toBe(false);
  });

  test("never twice", () => {
    expect(practiceGate({ alreadyRequested: true })).toBe(false);
  });

  test("an exam-only earlier day counts towards the three", () => {
    expect(practiceGate({ activeDays: [day(0)], attemptTimes: [NOW - DAY, NOW - 5 * DAY] })).toBe(
      true
    );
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

  test("a strong practice session requests too", async () => {
    const { deps, calls } = fakeDeps();
    expect(await maybeRequestStoreReview(strongSession, { deps })).toBe(true);
    expect(calls.requests).toBe(1);
  });

  test("the two triggers share one flag: never twice across them", async () => {
    const { deps, calls } = fakeDeps();
    expect(await maybeRequestStoreReview(strongSession, { deps })).toBe(true);
    expect(await maybeRequestStoreReview(returningPass, { deps })).toBe(false);
    expect(await maybeRequestStoreReview(strongSession, { deps })).toBe(false);
    expect(calls.requests).toBe(1);
  });

  test("a moment that does not qualify touches neither storage nor the store", async () => {
    const { deps, calls } = fakeDeps();
    expect(await maybeRequestStoreReview({ ...returningPass, passed: false }, { deps })).toBe(false);
    expect(await maybeRequestStoreReview({ ...strongSession, correct: 6 }, { deps })).toBe(false);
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
    const ok = await maybeRequestStoreReview(strongSession, { deps, stillRelevant: () => false });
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
