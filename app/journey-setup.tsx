import React, { useMemo, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CalendarDays, Languages, Route } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useJourney } from "@/contexts/JourneyContext";
import { useTheme } from "@/hooks/useTheme";
import { MIN_TAP, radius, space, type, type ThemeColors } from "@/constants/theme";
import type { SupportLanguage } from "@/lib/journey";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
/** A format example that is always in the future, about three months out. */
const exampleDate = () => new Date(Date.now() + 90 * 86_400_000).toISOString().slice(0, 10);

export default function JourneySetupScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const c = useTheme();
  const s = useMemo(() => styles(c), [c]);
  const journey = useJourney();
  const [language, setLanguage] = useState<SupportLanguage>(journey.supportLanguage);
  const [examDate, setExamDate] = useState(journey.examDate ?? "");
  const validDate = !examDate || (DATE_PATTERN.test(examDate) && !Number.isNaN(new Date(`${examDate}T12:00:00`).getTime()));

  const save = () => {
    if (!validDate) return;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    journey.updateProfile({ supportLanguage: language, ...(examDate ? { examDate } : {}) });
    router.replace("/");
  };

  return (
    <KeyboardAvoidingView style={s.screen} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={[s.content, { paddingTop: insets.top + space.xl, paddingBottom: insets.bottom + space.xl }]}>
        <View style={s.icon}><Route size={28} color={c.primary} /></View>
        <Text style={s.eyebrow}>IHR PERSÖNLICHER WEG</Text>
        <Text style={s.title}>Nicht nur Fragen. Ein Plan bis zum Prüfungstag.</Text>
        <Text style={s.lead}>Anker verbindet Staatskunde, Prüfungssprache und praktische Vorbereitung in einer kurzen Route für jeden Tag.</Text>

        <View style={s.card}>
          <View style={s.rowTitle}><Languages size={19} color={c.primary} /><Text style={s.cardTitle}>Sprachhilfe</Text></View>
          <Text style={s.hint}>Die Aufgaben bleiben auf Deutsch. Schwierige Begriffe erklären wir auf Wunsch zusätzlich auf Englisch.</Text>
          <View style={s.segment}>
            {(["de", "en"] as const).map((item) => (
              <TouchableOpacity key={item} testID={`support-${item}`} onPress={() => setLanguage(item)} style={[s.segmentItem, language === item && s.segmentActive]}>
                <Text style={[s.segmentText, language === item && { color: c.primary }]}>{item === "de" ? "Einfaches Deutsch" : "Deutsch + English"}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={s.card}>
          <View style={s.rowTitle}><CalendarDays size={19} color={c.primary} /><Text style={s.cardTitle}>Prüfungstermin (optional)</Text></View>
          <Text style={s.hint}>Mit einem Datum passt Anker den täglichen Umfang an. Es wird nur auf diesem Gerät gespeichert.</Text>
          <TextInput
            testID="exam-date"
            value={examDate}
            onChangeText={setExamDate}
            placeholder={exampleDate()}
            placeholderTextColor={c.textMuted}
            keyboardType="numbers-and-punctuation"
            autoCapitalize="none"
            style={[s.input, !validDate && { borderColor: c.danger }]}
          />
          {!validDate && <Text style={s.error}>Bitte im Format JJJJ-MM-TT eingeben.</Text>}
        </View>

        <TouchableOpacity testID="save-journey" disabled={!validDate} onPress={save} style={[s.primary, !validDate && { opacity: 0.45 }]}>
          <Text style={s.primaryText}>Meinen Weg erstellen</Text>
        </TouchableOpacity>
        <Text style={s.legal}>Anker ist eine unabhängige Lernhilfe und gibt keine Rechts- oder Einbürgerungsberatung.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = (c: ThemeColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.background },
  content: { paddingHorizontal: space.lg },
  icon: { width: 58, height: 58, borderRadius: radius.lg, backgroundColor: c.primarySoft, alignItems: "center", justifyContent: "center", marginBottom: space.lg },
  eyebrow: { ...type.captionStrong, color: c.primary, letterSpacing: 1 },
  title: { ...type.display, color: c.text, marginTop: space.sm },
  lead: { ...type.body, color: c.textSecondary, marginTop: space.md, marginBottom: space.lg },
  card: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: radius.lg, padding: space.base, marginBottom: space.base },
  rowTitle: { flexDirection: "row", alignItems: "center", gap: space.sm },
  cardTitle: { ...type.bodyStrong, color: c.text },
  hint: { ...type.caption, color: c.textMuted, marginTop: space.sm, marginBottom: space.md },
  segment: { flexDirection: "row", gap: space.sm },
  segmentItem: { flex: 1, minHeight: MIN_TAP, borderRadius: radius.sm, borderWidth: 1, borderColor: c.border, alignItems: "center", justifyContent: "center", paddingHorizontal: space.sm },
  segmentActive: { borderColor: c.primary, backgroundColor: c.primarySoft },
  segmentText: { ...type.captionStrong, color: c.textSecondary, textAlign: "center" },
  input: { minHeight: MIN_TAP + 4, borderWidth: 1, borderColor: c.border, borderRadius: radius.sm, paddingHorizontal: space.md, ...type.body, color: c.text, backgroundColor: c.background },
  error: { ...type.caption, color: c.danger, marginTop: space.xs },
  primary: { minHeight: 54, borderRadius: radius.lg, backgroundColor: c.primary, alignItems: "center", justifyContent: "center", marginTop: space.sm },
  primaryText: { ...type.bodyStrong, color: c.onPrimary },
  legal: { ...type.caption, color: c.textMuted, textAlign: "center", marginTop: space.base },
});
