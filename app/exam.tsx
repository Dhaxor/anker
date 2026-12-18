import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  useColorScheme,
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { X, ArrowRight, Award, RotateCcw } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useProgress } from "@/contexts/ProgressContext";
import { useEntitlement } from "@/contexts/EntitlementContext";
import { GRADE } from "@/lib/fsrs";
import {
  EXAM_MINUTES,
  EXAM_PASS_MARK,
  EXAM_TOTAL,
  Question,
  buildExam,
} from "@/lib/questionBank";
import {
  REVIEW_PROMPT_DELAY_MS,
  maybeRequestStoreReview,
  type ReviewMoment,
} from "@/lib/reviewPrompt";
import { palette, space, type, radius, elevation, MIN_TAP, type ThemeColors } from "@/constants/theme";

function mmss(totalSeconds: number): string {
  const m = Math.floor(Math.max(0, totalSeconds) / 60);
  const s = Math.max(0, totalSeconds) % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function ExamScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scheme = useColorScheme();
  const c = scheme === "dark" ? palette.dark : palette.light;
  const s = useMemo(() => styles(c), [c]);
  const { ready, region, answer, recordAttempt, stats } = useProgress();
  const { ready: entitlementReady, can, noteExamTaken } = useEntitlement();

  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [index, setIndex] = useState(0);
  const [picks, setPicks] = useState<(number | null)[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(EXAM_MINUTES * 60);
  const graded = useRef(false);
  /** set by finish() on a pass; read once the verdict is on screen */
  const reviewMoment = useRef<ReviewMoment | null>(null);

  useEffect(() => {
    // The gate is for STARTING an exam only. Finishing the free one uses up the
    // allowance, which flips can("exam") while the verdict is on screen; checking
    // it again here threw free users onto the paywall before they saw their score.
    if (!ready || !entitlementReady || questions !== null) return;
    if (!can("exam")) {
      router.replace("/paywall");
      return;
    }
    if (region) {
      const exam = buildExam(region, Date.now());
      setQuestions(exam);
      setPicks(Array(exam.length).fill(null));
    }
  }, [ready, entitlementReady, region, questions, can, router]);

  // Real exams are timed; practising untimed then meeting a clock on the day is
  // the classic failure mode.
  useEffect(() => {
    if (questions === null || submitted) return;
    const t = setInterval(() => setSecondsLeft((v) => Math.max(0, v - 1)), 1000);
    return () => clearInterval(t);
  }, [questions, submitted]);

  const score = useMemo(
    () =>
      questions === null
        ? 0
        : questions.reduce((n, q, i) => (picks[i] === q.correct ? n + 1 : n), 0),
    [questions, picks]
  );

  const finish = React.useCallback(() => {
    if (graded.current || questions === null) return;
    graded.current = true;
    const correct = questions.reduce((n, q, i) => (picks[i] === q.correct ? n + 1 : n), 0);
    const passed = correct >= EXAM_PASS_MARK;
    // The history that led up to this exam; the gate counts today itself.
    reviewMoment.current = passed
      ? {
          kind: "exam",
          passed,
          activeDays: stats.activeDays,
          attemptTimes: stats.attempts.map((a) => a.at),
          now: Date.now(),
        }
      : null;
    // Feed the result back into the scheduler so the exam doubles as a review.
    questions.forEach((q, i) => answer(q.id, picks[i] === q.correct ? GRADE.GOOD : GRADE.AGAIN));
    recordAttempt(correct, passed);
    noteExamTaken();
    void Haptics.notificationAsync(
      passed ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning
    );
    setSubmitted(true);
  }, [questions, picks, answer, recordAttempt, noteExamTaken, stats]);

  useEffect(() => {
    if (secondsLeft === 0 && questions !== null && !submitted) finish();
  }, [secondsLeft, questions, submitted, finish]);

  // The peak moment of the whole product: the verdict. It earns a real
  // entrance — the badge springs in and the score lifts — because this is the
  // moment the user came for. Deliberately restrained: this is a government
  // exam, and confetti over "Noch nicht bestanden" would be tone deaf.
  const badgeScale = useRef(new Animated.Value(0.8)).current;
  const resultFade = useRef(new Animated.Value(0)).current;
  const resultLift = useRef(new Animated.Value(12)).current;

  useEffect(() => {
    if (!submitted) {
      badgeScale.setValue(0.8);
      resultFade.setValue(0);
      resultLift.setValue(12);
      return;
    }
    Animated.parallel([
      Animated.spring(badgeScale, { toValue: 1, friction: 5, tension: 90, useNativeDriver: true }),
      Animated.timing(resultFade, {
        toValue: 1,
        duration: 320,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(resultLift, {
        toValue: 0,
        duration: 320,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start();
  }, [submitted, badgeScale, resultFade, resultLift]);

  // A pass is the one moment a candidate is unambiguously glad they used
  // Anker, so that is when we ask for a rating: once ever, never after a fail,
  // and only after "Bestanden" has had a beat on screen. Leaving the result or
  // starting another exam cancels it, so the sheet can never cover a question.
  useEffect(() => {
    const moment = reviewMoment.current;
    if (!submitted || !moment) return;
    let live = true;
    const timer = setTimeout(() => {
      void maybeRequestStoreReview(moment, { stillRelevant: () => live });
    }, REVIEW_PROMPT_DELAY_MS);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [submitted]);

  if (questions === null) {
    return (
      <View style={[s.screen, s.centered]}>
        <ActivityIndicator color={c.primary} />
      </View>
    );
  }

  if (submitted) {
    const passed = score >= EXAM_PASS_MARK;
    const accent = passed ? c.success : c.warning;
    return (
      <ScrollView
        style={s.screen}
        contentContainerStyle={[s.resultWrap, { paddingTop: insets.top + space.xxl, paddingBottom: insets.bottom + space.xl }]}
      >
        <Animated.View
          style={[
            s.resultBadge,
            { backgroundColor: passed ? c.successSoft : c.warningSoft, transform: [{ scale: badgeScale }] },
          ]}
        >
          <Award size={34} color={accent} />
        </Animated.View>
        <Animated.View
          style={{ alignItems: "center", opacity: resultFade, transform: [{ translateY: resultLift }] }}
        >
          <Text style={[s.resultScore, { color: accent }]} testID="exam-score">
            {score} / {EXAM_TOTAL}
          </Text>
          <Text style={s.resultHead} testID="exam-verdict">
            {passed ? "Bestanden" : "Noch nicht bestanden"}
          </Text>
        </Animated.View>
        <Text style={s.resultSub}>
          {passed
            ? `Sie liegen ${score - EXAM_PASS_MARK} Punkte über der Grenze von ${EXAM_PASS_MARK}. So sicher würden Sie auch im Amt bestehen.`
            : `Sie brauchen ${EXAM_PASS_MARK} richtige Antworten — es fehlen noch ${EXAM_PASS_MARK - score}. Die Fragen, die Sie verpasst haben, stehen jetzt oben in Ihrer Übung.`}
        </Text>

        <TouchableOpacity
          style={s.primary}
          testID="exam-again"
          activeOpacity={0.85}
          onPress={() => {
            // The free exam is spent by now, so a second one needs Pro.
            if (!can("exam")) {
              router.push("/paywall");
              return;
            }
            graded.current = false;
            const next = buildExam(region!, Date.now());
            setQuestions(next);
            setPicks(Array(next.length).fill(null));
            setIndex(0);
            setSecondsLeft(EXAM_MINUTES * 60);
            setSubmitted(false);
          }}
        >
          <RotateCcw size={18} color={c.onPrimary} />
          <Text style={s.primaryText}>Noch einmal</Text>
        </TouchableOpacity>
        <TouchableOpacity style={s.ghost} onPress={() => router.back()} testID="exam-close">
          <Text style={s.ghostText}>Zur Übersicht</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  const q = questions[index];
  const isLast = index === questions.length - 1;
  const answeredCount = picks.filter((p) => p !== null).length;

  return (
    <View style={s.screen}>
      <View style={[s.topBar, { paddingTop: insets.top + space.sm }]}>
        <TouchableOpacity
          testID="exam-exit"
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          onPress={() =>
            // Button wording matters here: "Abbrechen" is what iOS German uses
            // to DISMISS a dialog, so labelling the destructive action that way
            // makes the safe-looking tap the one that destroys a 60-minute
            // exam. Both buttons now say what they do.
            Alert.alert("Prüfung beenden?", "Ihr Ergebnis wird nicht gespeichert.", [
              { text: "Fortsetzen", style: "cancel" },
              { text: "Beenden", style: "destructive", onPress: () => router.back() },
            ])
          }
        >
          <X size={22} color={c.textMuted} />
        </TouchableOpacity>
        <Text style={s.counter}>
          Frage {index + 1} von {questions.length}
        </Text>
        <Text style={[s.timer, secondsLeft < 300 && { color: c.danger }]} testID="exam-timer">
          {mmss(secondsLeft)}
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={[s.content, { paddingBottom: insets.bottom + 120 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={s.questionBlock}>
          {q.region !== "Allgemein" && <Text style={s.regionTag}>{q.region}</Text>}
          <Text style={s.question} testID="exam-question">
            {q.question}
          </Text>
        </View>
        {/* Bottom-anchored so every option sits in the thumb zone. */}
        <View style={s.options}>
        {q.options.map((opt, i) => {
          const chosen = picks[index] === i;
          return (
            <TouchableOpacity
              key={i}
              testID={`exam-option-${i}`}
              activeOpacity={0.7}
              style={[s.option, chosen && { borderColor: c.primary, backgroundColor: c.primarySoft }]}
              onPress={() => {
                void Haptics.selectionAsync();
                setPicks((prev) => prev.map((p, j) => (j === index ? i : p)));
              }}
            >
              <View style={[s.radio, chosen && { borderColor: c.primary, backgroundColor: c.primary }]} />
              <Text style={[s.optionText, chosen && { color: c.primary }]}>{opt}</Text>
            </TouchableOpacity>
          );
        })}
        </View>
        {/* No feedback until the end — that is what makes it a rehearsal. */}
      </ScrollView>

      <View style={[s.dock, { paddingBottom: insets.bottom + space.base }]}>
        <TouchableOpacity
          style={s.primary}
          activeOpacity={0.85}
          testID={isLast ? "exam-submit" : "exam-next"}
          onPress={() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            if (isLast) {
              if (answeredCount < questions.length) {
                Alert.alert(
                  "Abgeben?",
                  `${questions.length - answeredCount} Fragen sind noch offen.`,
                  [
                    { text: "Zurück", style: "cancel" },
                    { text: "Trotzdem abgeben", onPress: finish },
                  ]
                );
              } else {
                finish();
              }
            } else {
              setIndex((i) => i + 1);
            }
          }}
        >
          <Text style={s.primaryText}>{isLast ? "Abgeben" : "Weiter"}</Text>
          <ArrowRight size={18} color={c.onPrimary} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = (c: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    centered: { alignItems: "center", justifyContent: "center" },

    topBar: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: space.md,
      paddingHorizontal: space.base,
      paddingBottom: space.md,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
    },
    counter: { ...type.caption, color: c.textMuted },
    timer: { ...type.captionStrong, color: c.textSecondary, fontVariant: ["tabular-nums"] },

    content: { paddingHorizontal: space.lg, paddingTop: space.lg, flexGrow: 1 },
    questionBlock: { flex: 1, justifyContent: "center", paddingBottom: space.lg },
    options: { marginTop: "auto" },
    regionTag: { ...type.caption, color: c.primary, marginBottom: space.sm },
    question: { ...type.title, color: c.text, marginBottom: space.lg, lineHeight: 28 },

    option: {
      flexDirection: "row",
      alignItems: "center",
      gap: space.md,
      minHeight: MIN_TAP + 12,
      backgroundColor: c.surface,
      borderRadius: radius.md,
      borderWidth: 1.5,
      borderColor: c.border,
      paddingHorizontal: space.base,
      paddingVertical: space.md,
      marginBottom: space.md,
    },
    radio: {
      width: 20,
      height: 20,
      borderRadius: 10,
      borderWidth: 2,
      borderColor: c.border,
    },
    optionText: { ...type.body, color: c.text, flex: 1 },

    dock: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
      paddingHorizontal: space.lg,
      paddingTop: space.md,
      backgroundColor: c.background,
      borderTopWidth: 1,
      borderTopColor: c.border,
    },
    primary: {
      // the result screen centres its children, which shrank this to its label
      alignSelf: "stretch",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: space.sm,
      height: 54,
      borderRadius: radius.lg,
      backgroundColor: c.primary,
      ...elevation(c, 1),
    },
    primaryText: { ...type.bodyStrong, color: c.onPrimary },
    ghost: { height: MIN_TAP, alignItems: "center", justifyContent: "center", marginTop: space.md },
    ghostText: { ...type.body, color: c.textMuted },

    resultWrap: { alignItems: "center", paddingHorizontal: space.lg },
    resultBadge: {
      width: 76,
      height: 76,
      borderRadius: radius.xl,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: space.lg,
    },
    resultScore: { fontSize: 56, lineHeight: 62, fontWeight: "700", fontVariant: ["tabular-nums"] },
    resultHead: { ...type.title, color: c.text, marginTop: space.sm },
    resultSub: {
      ...type.body,
      color: c.textSecondary,
      textAlign: "center",
      marginTop: space.md,
      marginBottom: space.xl,
    },
  });
