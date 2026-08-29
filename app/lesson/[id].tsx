import React, { useMemo, useState } from "react";
import { Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BookOpenCheck, Check, ChevronLeft, ExternalLink, Lightbulb, X } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useJourney } from "@/contexts/JourneyContext";
import { useTheme } from "@/hooks/useTheme";
import { lessonById } from "@/lib/journey";
import { MIN_TAP, radius, space, type, type ThemeColors } from "@/constants/theme";

export default function CivicLessonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const c = useTheme();
  const s = useMemo(() => styles(c), [c]);
  const journey = useJourney();
  const lesson = lessonById(id ?? "");
  const [picked, setPicked] = useState<number | null>(null);

  if (!lesson) return <View style={[s.screen, s.center]}><Text style={s.title}>Lektion nicht gefunden</Text></View>;
  const correct = picked === lesson.check.correct;

  return (
    <View style={s.screen}>
      <View style={[s.header, { paddingTop: insets.top + space.sm }]}>
        <TouchableOpacity onPress={() => router.back()} style={s.back} testID="lesson-back"><ChevronLeft size={22} color={c.text} /></TouchableOpacity>
        <Text style={s.headerTitle}>Bürgerwissen verstehen</Text><View style={s.back} />
      </View>
      <ScrollView contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xl }]} showsVerticalScrollIndicator={false}>
        <Text style={s.eyebrow}>{lesson.category.toUpperCase()}</Text>
        <Text style={s.title}>{lesson.title}</Text>
        <Text style={s.promise}>{lesson.promise}</Text>
        {lesson.explanation.map((paragraph) => <Text key={paragraph} style={s.paragraph}>{paragraph}</Text>)}

        <View style={s.hook}>
          <Lightbulb size={20} color={c.warning} />
          <View style={{ flex: 1 }}><Text style={s.hookLabel}>MERKSATZ</Text><Text style={s.hookText}>{lesson.memoryHook}</Text></View>
        </View>

        <Text style={s.sectionTitle}>Prüfungssprache entschlüsselt</Text>
        {lesson.vocabulary.map((word) => (
          <View key={word.term} style={s.vocab}>
            <Text style={s.vocabTerm}>{word.term}</Text>
            <Text style={s.vocabMeaning}>{journey.supportLanguage === "en" ? word.english : word.plainGerman}</Text>
          </View>
        ))}

        <View style={s.checkCard}>
          <BookOpenCheck size={22} color={c.primary} />
          <Text style={s.sectionTitle}>Kurz prüfen</Text>
          <Text style={s.checkQuestion}>{lesson.check.question}</Text>
          {lesson.check.options.map((option, index) => {
            const showRight = picked !== null && index === lesson.check.correct;
            const showWrong = picked === index && !showRight;
            return (
              <TouchableOpacity key={option} testID={`lesson-option-${index}`} disabled={picked !== null} onPress={() => { setPicked(index); void Haptics.notificationAsync(index === lesson.check.correct ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning); }} style={[s.option, showRight && { borderColor: c.success, backgroundColor: c.successSoft }, showWrong && { borderColor: c.danger, backgroundColor: c.dangerSoft }]}>
                <Text style={[s.optionText, showRight && { color: c.success }, showWrong && { color: c.danger }]}>{option}</Text>
                {showRight ? <Check size={18} color={c.success} /> : showWrong ? <X size={18} color={c.danger} /> : null}
              </TouchableOpacity>
            );
          })}
          {picked !== null && <Text style={s.why}>{lesson.check.why}</Text>}
        </View>

        <TouchableOpacity testID="lesson-source" onPress={() => void Linking.openURL(lesson.source.url)} style={s.source}>
          <ExternalLink size={17} color={c.primary} /><Text style={s.sourceText}>Amtliche Quelle: {lesson.source.title}</Text>
        </TouchableOpacity>
        <TouchableOpacity testID="complete-lesson" disabled={!correct} onPress={() => { journey.completeLesson(lesson.id); void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); router.replace("/"); }} style={[s.primary, !correct && { opacity: 0.4 }]}>
          <Text style={s.primaryText}>{journey.completedLessonIds.includes(lesson.id) ? "Zurück zu meinem Weg" : "Lektion abschließen"}</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = (c: ThemeColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.background }, center: { alignItems: "center", justifyContent: "center" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: space.base, paddingBottom: space.md },
  back: { width: 32, height: 32, alignItems: "center", justifyContent: "center" }, headerTitle: { ...type.bodyStrong, color: c.text },
  content: { paddingHorizontal: space.lg }, eyebrow: { ...type.captionStrong, color: c.primary, letterSpacing: 1, marginTop: space.md },
  title: { ...type.display, color: c.text, marginTop: space.sm }, promise: { ...type.bodyStrong, color: c.textSecondary, marginTop: space.sm, marginBottom: space.lg },
  paragraph: { ...type.body, color: c.textSecondary, marginBottom: space.md },
  hook: { flexDirection: "row", gap: space.md, backgroundColor: c.warningSoft, borderRadius: radius.lg, padding: space.base, marginVertical: space.md },
  hookLabel: { ...type.captionStrong, color: c.warning }, hookText: { ...type.bodyStrong, color: c.text, marginTop: space.xs },
  sectionTitle: { ...type.title, color: c.text, marginTop: space.lg, marginBottom: space.md },
  vocab: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: radius.md, padding: space.md, marginBottom: space.sm },
  vocabTerm: { ...type.bodyStrong, color: c.text }, vocabMeaning: { ...type.caption, color: c.textMuted, marginTop: space.xs },
  checkCard: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.primaryBorder, borderRadius: radius.lg, padding: space.base, marginTop: space.lg },
  checkQuestion: { ...type.bodyStrong, color: c.text, marginBottom: space.md },
  option: { minHeight: MIN_TAP, flexDirection: "row", alignItems: "center", gap: space.sm, borderWidth: 1, borderColor: c.border, borderRadius: radius.sm, padding: space.md, marginBottom: space.sm },
  optionText: { ...type.body, color: c.text, flex: 1 }, why: { ...type.caption, color: c.textSecondary, marginTop: space.sm },
  source: { flexDirection: "row", alignItems: "center", gap: space.sm, minHeight: MIN_TAP, marginTop: space.md }, sourceText: { ...type.captionStrong, color: c.primary, flex: 1 },
  primary: { minHeight: 54, borderRadius: radius.lg, backgroundColor: c.primary, alignItems: "center", justifyContent: "center", marginTop: space.md }, primaryText: { ...type.bodyStrong, color: c.onPrimary },
});
