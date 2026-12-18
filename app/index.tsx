import React, { useEffect, useMemo } from "react";
import { ActivityIndicator, Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AlertTriangle, BookOpen, CalendarClock, Check, ChevronRight, ClipboardCheck, Flame, Languages, MapPinned, Settings, ShieldCheck, Sparkles } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useProgress } from "@/contexts/ProgressContext";
import { useJourney } from "@/contexts/JourneyContext";
import { useTheme } from "@/hooks/useTheme";
import { BUNDESLAENDER, EXAM_PASS_MARK, EXAM_TOTAL } from "@/lib/questionBank";
import { buildDailyJourney } from "@/lib/journey";
import { displayPercent } from "@/lib/readiness";
import { elevation, MIN_TAP, radius, space, type, type ThemeColors } from "@/constants/theme";

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const c = useTheme();
  const s = useMemo(() => styles(c), [c]);
  const progress = useProgress();
  const journey = useJourney();

  useEffect(() => {
    if (progress.ready && journey.ready && progress.region && !journey.configured) router.replace("/journey-setup" as never);
  }, [progress.ready, progress.region, journey.ready, journey.configured, router]);

  if (!progress.ready || !journey.ready) return <View style={[s.screen, s.center]}><ActivityIndicator color={c.primary} /></View>;

  if (!progress.region) {
    return (
      <ScrollView style={s.screen} contentContainerStyle={[s.content, { paddingTop: insets.top + space.xl }]}>
        <View style={s.brandMark}><MapPinned size={28} color={c.primary} /></View>
        <Text style={s.eyebrow}>ANKER CITIZENSHIP JOURNEY</Text>
        <Text style={s.title}>Welches Bundesland gehört zu Ihrem Weg?</Text>
        <Text style={s.lead}>Drei Prüfungsfragen betreffen Ihr Bundesland. Danach erstellt Anker Ihre persönliche Tagesroute.</Text>
        <View style={s.landGrid}>
          {BUNDESLAENDER.map((land) => <TouchableOpacity key={land} testID={`land-${land}`} style={s.landChip} onPress={() => { progress.setRegion(land); void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push("/journey-setup" as never); }}><Text style={s.landText}>{land}</Text></TouchableOpacity>)}
        </View>
      </ScrollView>
    );
  }

  if (!journey.configured) return <View style={[s.screen, s.center]}><ActivityIndicator color={c.primary} /></View>;

  const route = buildDailyJourney({ cards: progress.cards, region: progress.region, completedLessonIds: journey.completedLessonIds, completedTaskIds: journey.completedTaskIds, examDate: journey.examDate, now: Date.now() });
  const readiness = progress.readiness!;
  const proof = displayPercent(readiness.passProbability);
  const taskDone = journey.completedTaskIds.includes(route.practicalTask.id);

  return (
    <View style={s.screen}>
      <ScrollView contentContainerStyle={[s.content, { paddingTop: insets.top + space.base, paddingBottom: insets.bottom + 120 }]} showsVerticalScrollIndicator={false}>
        <View style={s.header}>
          <View><Text style={s.eyebrow}>IHR WEG HEUTE</Text><Text style={s.region}>{progress.region}</Text></View>
          <View style={s.headerActions}>{progress.streak > 0 && <View style={s.streak}><Flame size={14} color={c.warning} /><Text style={s.streakText}>{progress.streak}</Text></View>}<TouchableOpacity testID="open-settings" onPress={() => router.push("/settings")} style={s.iconButton}><Settings size={20} color={c.textMuted} /></TouchableOpacity></View>
        </View>

        {route.daysToExam !== undefined && <View style={s.countdown}><CalendarClock size={18} color={c.primary} /><Text style={s.countdownText}>{route.daysToExam === 0 ? "Prüfungstag" : `Noch ${route.daysToExam} Tage`} · heute {route.questionCount} Fragen</Text></View>}

        <TouchableOpacity testID="open-daily-lesson" activeOpacity={0.82} onPress={() => router.push({ pathname: "/lesson/[id]", params: { id: route.lesson.id } } as never)} style={s.hero}>
          <View style={s.heroTop}><View style={s.heroIcon}><Sparkles size={22} color={c.primary} /></View><Text style={s.step}>SCHRITT 1 · VERSTEHEN</Text></View>
          <Text style={s.heroTitle}>{route.lesson.title}</Text><Text style={s.heroBody}>{route.lesson.promise}</Text>
          <View style={s.heroAction}><Text style={s.heroActionText}>Originale Lektion öffnen</Text><ChevronRight size={18} color={c.primary} /></View>
        </TouchableOpacity>

        <View style={s.routeLine} />
        <TouchableOpacity testID="start-practice" onPress={() => router.push("/practice")} style={s.routeCard}>
          <View style={s.routeIcon}><BookOpen size={20} color={c.primary} /></View>
          <View style={{ flex: 1 }}><Text style={s.step}>SCHRITT 2 · ANWENDEN</Text><Text style={s.cardTitle}>{route.questionCount} adaptive Fragen</Text><Text style={s.cardBody}>{route.weakCategory ? `Heute mit Fokus auf ${route.weakCategory}.` : "Anker findet die beste nächste Frage für Sie."}</Text></View><ChevronRight size={18} color={c.textMuted} />
        </TouchableOpacity>

        <View style={s.routeLine} />
        <View style={s.routeCard}>
          <View style={s.routeIcon}><ClipboardCheck size={20} color={c.primary} /></View>
          <View style={{ flex: 1 }}><Text style={s.step}>SCHRITT 3 · VORBEREITEN</Text><Text style={s.cardTitle}>{route.practicalTask.title}</Text><Text style={s.cardBody}>{route.practicalTask.body}</Text>{route.practicalTask.sourceUrl && <TouchableOpacity testID="open-task-source" onPress={() => void Linking.openURL(route.practicalTask.sourceUrl!)}><Text style={s.inlineLink}>Amtliche Seite öffnen</Text></TouchableOpacity>}</View>
          <TouchableOpacity testID="complete-practical-task" disabled={taskDone} onPress={() => { journey.completeTask(route.practicalTask.id); void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); }} style={[s.checkButton, taskDone && { backgroundColor: c.successSoft }]}><Check size={19} color={taskDone ? c.success : c.primary} /></TouchableOpacity>
        </View>

        <Text style={s.sectionTitle}>Ihre drei Vorbereitungsspuren</Text>
        <View style={s.lanes}>
          <View style={s.lane}><ShieldCheck size={18} color={c.primary} /><Text style={s.laneTitle}>Wissen</Text><Text style={s.laneBody}>{journey.completedLessonIds.length} Lektionen verstanden</Text></View>
          <View style={s.lane}><Languages size={18} color={c.primary} /><Text style={s.laneTitle}>Sprache</Text><Text style={s.laneBody}>{journey.supportLanguage === "en" ? "English support" : "Einfaches Deutsch"}</Text></View>
          <View style={s.lane}><MapPinned size={18} color={c.primary} /><Text style={s.laneTitle}>Logistik</Text><Text style={s.laneBody}>{journey.completedTaskIds.length} Schritte erledigt</Text></View>
        </View>

        <View style={s.readiness} testID="readiness-card"><View style={{ flex: 1 }}><Text style={s.step}>PRÜFUNGSBEREITSCHAFT</Text><Text style={s.readinessTitle}>{readiness.expectedScore.toFixed(0)} von {EXAM_TOTAL} erwartet</Text><Text style={s.cardBody}>{proof}% geschätzte Bestehenschance · benötigt: {EXAM_PASS_MARK}</Text></View><TouchableOpacity testID="start-exam" onPress={() => router.push("/exam")}><Text style={s.inlineLink}>Simulation</Text></TouchableOpacity></View>

        {/* Weak spots is one of the three things Pro sells, so it has to be one tap
            from home. The screen itself sends free users to the paywall. */}
        <TouchableOpacity testID="open-review" activeOpacity={0.7} onPress={() => { void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push("/review" as never); }} style={[s.routeCard, { marginTop: space.md }]}>
          <View style={s.routeIcon}><AlertTriangle size={20} color={c.primary} /></View>
          <View style={{ flex: 1 }}><Text style={s.step}>GEZIELT ÜBEN</Text><Text style={s.cardTitle}>Ihre Schwachstellen</Text><Text style={s.cardBody}>Die Fragen, die Sie immer wieder falsch beantworten.</Text></View><ChevronRight size={18} color={c.textMuted} />
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = (c: ThemeColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.background }, center: { alignItems: "center", justifyContent: "center" }, content: { paddingHorizontal: space.lg }, brandMark: { width: 58, height: 58, borderRadius: radius.lg, backgroundColor: c.primarySoft, alignItems: "center", justifyContent: "center", marginBottom: space.lg },
  eyebrow: { ...type.captionStrong, color: c.primary, letterSpacing: 1 }, title: { ...type.display, color: c.text, marginTop: space.sm }, lead: { ...type.body, color: c.textSecondary, marginTop: space.md, marginBottom: space.lg }, landGrid: { flexDirection: "row", flexWrap: "wrap", gap: space.sm }, landChip: { minHeight: MIN_TAP, paddingHorizontal: space.base, justifyContent: "center", backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: radius.md }, landText: { ...type.captionStrong, color: c.text },
  header: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", marginBottom: space.base }, region: { ...type.display, color: c.text, marginTop: space.xs }, headerActions: { flexDirection: "row", alignItems: "center", gap: space.sm }, iconButton: { width: 40, height: 40, alignItems: "center", justifyContent: "center" }, streak: { flexDirection: "row", alignItems: "center", gap: space.xs, paddingHorizontal: space.md, paddingVertical: space.sm, borderRadius: radius.pill, backgroundColor: c.warningSoft }, streakText: { ...type.captionStrong, color: c.warning },
  countdown: { flexDirection: "row", alignItems: "center", gap: space.sm, backgroundColor: c.primarySoft, borderRadius: radius.md, padding: space.md, marginBottom: space.base }, countdownText: { ...type.captionStrong, color: c.primary }, hero: { backgroundColor: c.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: c.primaryBorder, padding: space.lg, ...elevation(c, 1) }, heroTop: { flexDirection: "row", alignItems: "center", gap: space.sm }, heroIcon: { width: 38, height: 38, borderRadius: radius.md, backgroundColor: c.primarySoft, alignItems: "center", justifyContent: "center" }, step: { ...type.captionStrong, color: c.primary, letterSpacing: 0.5 }, heroTitle: { ...type.title, color: c.text, marginTop: space.base }, heroBody: { ...type.body, color: c.textSecondary, marginTop: space.sm }, heroAction: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: space.lg }, heroActionText: { ...type.bodyStrong, color: c.primary },
  routeLine: { width: 2, height: space.base, backgroundColor: c.primaryBorder, marginLeft: 42 }, routeCard: { flexDirection: "row", alignItems: "flex-start", gap: space.md, backgroundColor: c.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: c.border, padding: space.base }, routeIcon: { width: 42, height: 42, borderRadius: radius.md, backgroundColor: c.primarySoft, alignItems: "center", justifyContent: "center" }, cardTitle: { ...type.bodyStrong, color: c.text, marginTop: space.xs }, cardBody: { ...type.caption, color: c.textMuted, marginTop: space.xs }, inlineLink: { ...type.captionStrong, color: c.primary, marginTop: space.sm }, checkButton: { width: MIN_TAP, height: MIN_TAP, borderRadius: radius.pill, backgroundColor: c.primarySoft, alignItems: "center", justifyContent: "center" },
  sectionTitle: { ...type.title, color: c.text, marginTop: space.xl, marginBottom: space.md }, lanes: { flexDirection: "row", gap: space.sm }, lane: { flex: 1, minHeight: 112, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: radius.md, padding: space.md }, laneTitle: { ...type.captionStrong, color: c.text, marginTop: space.sm }, laneBody: { ...type.caption, color: c.textMuted, marginTop: space.xs }, readiness: { flexDirection: "row", alignItems: "center", gap: space.md, backgroundColor: c.surfaceSunken, borderRadius: radius.lg, padding: space.base, marginTop: space.base }, readinessTitle: { ...type.bodyStrong, color: c.text, marginTop: space.xs },
});
