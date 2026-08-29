import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { SupportLanguage } from "@/lib/journey";

const STORAGE_KEY = "anker.journey.v1";

interface JourneyState {
  configured: boolean;
  supportLanguage: SupportLanguage;
  examDate?: string;
  completedLessonIds: string[];
  completedTaskIds: string[];
}

const DEFAULT_STATE: JourneyState = {
  configured: false,
  supportLanguage: "de",
  completedLessonIds: [],
  completedTaskIds: [],
};

interface JourneyValue extends JourneyState {
  ready: boolean;
  updateProfile: (profile: { supportLanguage: SupportLanguage; examDate?: string }) => void;
  completeLesson: (id: string) => void;
  completeTask: (id: string) => void;
  resetJourney: () => void;
}

const Ctx = createContext<JourneyValue | null>(null);

function normalise(value: Partial<JourneyState>): JourneyState {
  return {
    ...DEFAULT_STATE,
    ...value,
    completedLessonIds: Array.isArray(value.completedLessonIds) ? value.completedLessonIds : [],
    completedTaskIds: Array.isArray(value.completedTaskIds) ? value.completedTaskIds : [],
  };
}

export function JourneyProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [state, setState] = useState<JourneyState>(DEFAULT_STATE);

  useEffect(() => {
    let stale = false;
    void AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!stale && raw) setState(normalise(JSON.parse(raw) as Partial<JourneyState>));
      })
      .catch(() => {})
      .finally(() => {
        if (!stale) setReady(true);
      });
    return () => {
      stale = true;
    };
  }, []);

  const persist = useCallback((next: JourneyState) => {
    setState(next);
    void AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
  }, []);

  const value = useMemo<JourneyValue>(() => ({
    ...state,
    ready,
    updateProfile: (profile) => persist({ ...state, ...profile, configured: true }),
    completeLesson: (id) => {
      if (!state.completedLessonIds.includes(id)) {
        persist({ ...state, completedLessonIds: [...state.completedLessonIds, id] });
      }
    },
    completeTask: (id) => {
      if (!state.completedTaskIds.includes(id)) {
        persist({ ...state, completedTaskIds: [...state.completedTaskIds, id] });
      }
    },
    resetJourney: () => persist(DEFAULT_STATE),
  }), [state, ready, persist]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useJourney(): JourneyValue {
  const value = useContext(Ctx);
  if (!value) throw new Error("useJourney must be used inside JourneyProvider");
  return value;
}
