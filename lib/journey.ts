import type { CardMap } from "./readiness";
import type { Bundesland } from "./questionBank";
import { weakestCategories } from "./review";

export type SupportLanguage = "de" | "en";

export interface CivicVocabulary {
  term: string;
  plainGerman: string;
  english: string;
}

export interface CivicLesson {
  id: string;
  category: string;
  title: string;
  promise: string;
  explanation: readonly string[];
  memoryHook: string;
  vocabulary: readonly CivicVocabulary[];
  check: { question: string; options: readonly string[]; correct: number; why: string };
  source: { title: string; url: string };
}

const GG = "https://www.gesetze-im-internet.de/gg/";
const BUNDESTAG = "https://www.bundestag.de/parlament/aufgaben";
const BUNDESRAT = "https://www.bundesrat.de/DE/bundesrat/aufgaben/aufgaben-node.html";
const BAMF = "https://www.bamf.de/DE/Themen/Integration/ZugewanderteTeilnehmende/Einbuergerung/einbuergerung-node.html";

export const CIVIC_LESSONS: readonly CivicLesson[] = [
  {
    id: "dignity-first",
    category: "Recht",
    title: "Warum Menschenwürde zuerst kommt",
    promise: "Verstehen Sie das Prinzip hinter vielen Grundrechtsfragen.",
    explanation: [
      "Artikel 1 beginnt nicht mit einer Behörde oder einer Staatsform, sondern mit dem Menschen. Die Würde jedes Menschen darf nicht davon abhängen, woher jemand kommt, was jemand glaubt oder wie nützlich jemand für andere ist.",
      "Der Staat muss die Menschenwürde nicht nur selbst achten. Er hat auch die Aufgabe, sie zu schützen. Deshalb ist Artikel 1 ein Schlüssel, mit dem sich viele Fragen zu Grundrechten einordnen lassen.",
    ],
    memoryHook: "Erst der Mensch, dann die Macht.",
    vocabulary: [
      { term: "Menschenwürde", plainGerman: "der unantastbare Wert jedes Menschen", english: "human dignity" },
      { term: "staatliche Gewalt", plainGerman: "alle Stellen, die für den Staat handeln", english: "public authority" },
    ],
    check: {
      question: "Was muss der Staat nach Artikel 1 mit der Menschenwürde tun?",
      options: ["Nur beschreiben", "Achten und schützen", "Bei Wahlen neu entscheiden"],
      correct: 1,
      why: "Artikel 1 verpflichtet alle staatliche Gewalt, die Menschenwürde zu achten und zu schützen.",
    },
    source: { title: "Grundgesetz, Artikel 1", url: `${GG}art_1.html` },
  },
  {
    id: "equal-before-law",
    category: "Recht",
    title: "Gleichheit ist keine Gleichförmigkeit",
    promise: "Unterscheiden Sie Gleichberechtigung von 'alle sind gleich'.",
    explanation: [
      "Artikel 3 sagt, dass alle Menschen vor dem Gesetz gleich sind. Das bedeutet nicht, dass jeder Mensch identische Bedürfnisse oder Lebenswege hat.",
      "Es bedeutet, dass der Staat sachliche Gründe braucht, wenn er Menschen unterschiedlich behandelt. Zugleich nennt das Grundgesetz Merkmale, wegen derer niemand benachteiligt oder bevorzugt werden darf.",
    ],
    memoryHook: "Gleiche Würde, faire Regeln, sachliche Gründe.",
    vocabulary: [
      { term: "Gleichberechtigung", plainGerman: "gleiche Rechte und Chancen", english: "equal rights" },
      { term: "Benachteiligung", plainGerman: "jemanden ohne fairen Grund schlechter stellen", english: "discrimination / disadvantage" },
    ],
    check: {
      question: "Was verlangt Gleichheit vor dem Gesetz?",
      options: ["Identische Lebensweisen", "Faire Regeln ohne willkürliche Benachteiligung", "Gleiche Berufe für alle"],
      correct: 1,
      why: "Gleichheit schützt vor willkürlicher Ungleichbehandlung; sie macht Menschen nicht gleichförmig.",
    },
    source: { title: "Grundgesetz, Artikel 3", url: `${GG}art_3.html` },
  },
  {
    id: "freedom-of-belief",
    category: "Religion und Kultur",
    title: "Religionsfreiheit schützt auch das Nichtglauben",
    promise: "Ordnen Sie religiöse Freiheit ohne Schlagwörter ein.",
    explanation: [
      "Das Grundgesetz schützt Glauben, Gewissen und religiöse oder weltanschauliche Bekenntnisse. Menschen dürfen eine Religion ausüben, wechseln oder keiner Religion angehören.",
      "Der Staat legt deshalb nicht fest, welche Überzeugung die richtige ist. Freiheit endet jedoch dort, wo andere Rechte oder allgemeine Gesetze verletzt werden.",
    ],
    memoryHook: "Glauben dürfen heißt auch: nicht glauben dürfen.",
    vocabulary: [
      { term: "Bekenntnis", plainGerman: "eine religiöse oder weltanschauliche Überzeugung", english: "creed / belief" },
      { term: "Gewissen", plainGerman: "das innere Urteil über richtig und falsch", english: "conscience" },
    ],
    check: {
      question: "Wer entscheidet in Deutschland über den persönlichen Glauben?",
      options: ["Der Staat", "Die Religionsgemeinschaft", "Jeder Mensch selbst"],
      correct: 2,
      why: "Religions- und Gewissensfreiheit schützen die persönliche Entscheidung.",
    },
    source: { title: "Grundgesetz, Artikel 4", url: `${GG}art_4.html` },
  },
  {
    id: "democratic-state",
    category: "Staat",
    title: "Die fünf Wörter hinter dem Staatsaufbau",
    promise: "Verstehen Sie, was demokratisch, sozial und föderal verbindet.",
    explanation: [
      "Artikel 20 beschreibt Deutschland als demokratischen und sozialen Bundesstaat. Staatliche Gewalt geht vom Volke aus und wird durch Wahlen, Abstimmungen und besondere Organe ausgeübt.",
      "Bundesstaat bedeutet: Macht und Aufgaben liegen nicht nur beim Bund. Auch die Länder besitzen eigene staatliche Zuständigkeiten. Sozial bedeutet: Der Staat trägt Verantwortung für sozialen Ausgleich und Schutz.",
    ],
    memoryHook: "Volk wählt, Gewalten teilen, Länder wirken, Recht bindet.",
    vocabulary: [
      { term: "Bundesstaat", plainGerman: "Bund und Länder teilen staatliche Aufgaben", english: "federal state" },
      { term: "Sozialstaat", plainGerman: "der Staat schützt vor sozialen Notlagen", english: "social state" },
    ],
    check: {
      question: "Von wem geht die Staatsgewalt aus?",
      options: ["Vom Volke", "Nur von Gerichten", "Von einzelnen Parteien"],
      correct: 0,
      why: "Artikel 20 legt fest: Alle Staatsgewalt geht vom Volke aus.",
    },
    source: { title: "Grundgesetz, Artikel 20", url: `${GG}art_20.html` },
  },
  {
    id: "separation-of-powers",
    category: "Politik",
    title: "Warum Macht auf drei Gewalten verteilt wird",
    promise: "Erkennen Sie Legislative, Exekutive und Judikative im Alltag.",
    explanation: [
      "Gesetze beschließen, Gesetze ausführen und über Streit nach Recht entscheiden sind unterschiedliche Aufgaben. Die Gewaltenteilung verteilt diese Aufgaben, damit Macht begrenzt und kontrolliert wird.",
      "Der Bundestag gehört zur Legislative, die Regierung zur Exekutive und unabhängige Gerichte zur Judikative. Die Bereiche arbeiten zusammen, sollen sich aber gegenseitig kontrollieren können.",
    ],
    memoryHook: "Regeln machen – Regeln anwenden – über Regeln urteilen.",
    vocabulary: [
      { term: "Legislative", plainGerman: "gesetzgebende Gewalt", english: "legislature" },
      { term: "Judikative", plainGerman: "Recht sprechende Gewalt", english: "judiciary" },
    ],
    check: {
      question: "Welche Gewalt entscheidet unabhängig über Rechtsstreitigkeiten?",
      options: ["Exekutive", "Judikative", "Legislative"],
      correct: 1,
      why: "Gerichte gehören zur Judikative, der Recht sprechenden Gewalt.",
    },
    source: { title: "Bundestag: Funktion und Aufgabe", url: BUNDESTAG },
  },
  {
    id: "bundestag-jobs",
    category: "Politik",
    title: "Der Bundestag macht mehr als Gesetze",
    promise: "Merken Sie sich die Hauptaufgaben als zusammenhängendes System.",
    explanation: [
      "Der Bundestag beschließt Gesetze und den Bundeshaushalt, kontrolliert die Bundesregierung und wählt den Bundeskanzler oder die Bundeskanzlerin.",
      "Diese Aufgaben hängen zusammen: Wer öffentliche Mittel bewilligt und Regeln beschließt, muss auch fragen können, wie die Regierung damit arbeitet.",
    ],
    memoryHook: "Gesetze, Geld, Regierungskontrolle, Kanzlerwahl.",
    vocabulary: [
      { term: "Bundeshaushalt", plainGerman: "Plan für Einnahmen und Ausgaben des Bundes", english: "federal budget" },
      { term: "Regierungskontrolle", plainGerman: "Parlament prüft und befragt die Regierung", english: "parliamentary scrutiny" },
    ],
    check: {
      question: "Welche Aufgabe gehört zum Bundestag?",
      options: ["Bundeskanzler wählen", "Urteile sprechen", "Reisepässe ausstellen"],
      correct: 0,
      why: "Der Bundestag wählt den Bundeskanzler oder die Bundeskanzlerin.",
    },
    source: { title: "Deutscher Bundestag: Aufgaben", url: BUNDESTAG },
  },
  {
    id: "bundesrat-bridge",
    category: "Bund und Länder",
    title: "Der Bundesrat ist die Stimme der Länder",
    promise: "Verwechseln Sie Bundesrat und Bundestag nie wieder.",
    explanation: [
      "Im Bundestag sitzen gewählte Abgeordnete. Im Bundesrat wirken die Regierungen der Länder an der Gesetzgebung und Verwaltung des Bundes sowie in Angelegenheiten der Europäischen Union mit.",
      "Der Bundesrat verbindet damit die Bundesebene mit den Ländern. Wie stark er bei einem Gesetz mitentscheidet, hängt von der Art des Gesetzes ab.",
    ],
    memoryHook: "Bundestag: Bürger wählen. Bundesrat: Länder wirken.",
    vocabulary: [
      { term: "Ländervertretung", plainGerman: "Vertretung der Bundesländer auf Bundesebene", english: "representation of the federal states" },
      { term: "mitwirken", plainGerman: "an einer Entscheidung beteiligt sein", english: "to participate" },
    ],
    check: {
      question: "Wessen Interessen bringt der Bundesrat auf Bundesebene ein?",
      options: ["Der Bundesländer", "Nur der Gemeinden", "Nur der Gerichte"],
      correct: 0,
      why: "Der Bundesrat ist das Organ, durch das die Länder auf Bundesebene mitwirken.",
    },
    source: { title: "Bundesrat: Aufgaben", url: BUNDESRAT },
  },
  {
    id: "free-elections",
    category: "Politik",
    title: "Fünf Eigenschaften einer demokratischen Wahl",
    promise: "Leiten Sie Wahlfragen aus den Prinzipien ab.",
    explanation: [
      "Bundestagswahlen sind allgemein, unmittelbar, frei, gleich und geheim. Allgemein betrifft die Wahlberechtigten, unmittelbar die direkte Wirkung der Stimmen ohne Wahlmänner.",
      "Frei heißt ohne unzulässigen Zwang, gleich heißt grundsätzlich gleiches Stimmgewicht und geheim schützt davor, dass die persönliche Wahlentscheidung beobachtet wird.",
    ],
    memoryHook: "A-U-F-G-G: allgemein, unmittelbar, frei, gleich, geheim.",
    vocabulary: [
      { term: "unmittelbar", plainGerman: "ohne eine dazwischengeschaltete Wahlperson", english: "direct" },
      { term: "Wahlgeheimnis", plainGerman: "niemand muss zeigen, was er gewählt hat", english: "secret ballot" },
    ],
    check: {
      question: "Welches Wahlprinzip schützt die unbeobachtete Stimmabgabe?",
      options: ["Geheim", "Allgemein", "Unmittelbar"],
      correct: 0,
      why: "Das Wahlgeheimnis schützt die persönliche Wahlentscheidung.",
    },
    source: { title: "Grundgesetz, Artikel 38", url: `${GG}art_38.html` },
  },
  {
    id: "chancellor-president",
    category: "Staat",
    title: "Kanzler und Bundespräsident: zwei verschiedene Rollen",
    promise: "Ordnen Sie Regierungsleitung und Staatsoberhaupt sicher zu.",
    explanation: [
      "Der Bundeskanzler oder die Bundeskanzlerin leitet die Bundesregierung und bestimmt die Richtlinien der Politik. Gewählt wird die Person vom Bundestag.",
      "Der Bundespräsident oder die Bundespräsidentin ist das Staatsoberhaupt. Die Wahl erfolgt durch die Bundesversammlung. Die Rollen sind getrennt, damit nicht alle staatliche Autorität in einem Amt liegt.",
    ],
    memoryHook: "Kanzler führt die Regierung; Präsident repräsentiert den Staat.",
    vocabulary: [
      { term: "Staatsoberhaupt", plainGerman: "höchstes repräsentatives Amt des Staates", english: "head of state" },
      { term: "Bundesversammlung", plainGerman: "Versammlung zur Wahl des Bundespräsidenten", english: "Federal Convention" },
    ],
    check: {
      question: "Wer wählt den Bundeskanzler oder die Bundeskanzlerin?",
      options: ["Der Bundestag", "Der Bundesrat allein", "Das Bundesverfassungsgericht"],
      correct: 0,
      why: "Die Kanzlerwahl ist eine Aufgabe des Bundestages.",
    },
    source: { title: "Bundestag: Wahl des Bundeskanzlers", url: `${BUNDESTAG}/kanzlerwahl` },
  },
  {
    id: "opposition-control",
    category: "Politik",
    title: "Opposition ist Teil der Demokratie, nicht ihr Gegner",
    promise: "Verstehen Sie, warum Widerspruch im Parlament notwendig ist.",
    explanation: [
      "Regierungsfraktionen tragen die Regierung; Oppositionsfraktionen unterstützen sie nicht. Trotzdem arbeitet die Opposition innerhalb derselben demokratischen Ordnung.",
      "Sie kritisiert, fragt nach, entwickelt Alternativen und hilft, die Regierung öffentlich zu kontrollieren. Politischer Streit ist deshalb nicht automatisch ein Zeichen, dass Demokratie nicht funktioniert.",
    ],
    memoryHook: "Widerspruch kontrolliert Macht.",
    vocabulary: [
      { term: "Opposition", plainGerman: "Parteien im Parlament, die nicht die Regierung tragen", english: "opposition" },
      { term: "Fraktion", plainGerman: "Zusammenschluss von Abgeordneten im Parlament", english: "parliamentary group" },
    ],
    check: {
      question: "Welche Aufgabe erfüllt die Opposition?",
      options: ["Regierung kontrollieren und Alternativen zeigen", "Gerichtsurteile ersetzen", "Wahlen abschaffen"],
      correct: 0,
      why: "Demokratische Opposition kontrolliert Regierungshandeln und bietet politische Alternativen.",
    },
    source: { title: "Deutscher Bundestag: Aufgaben", url: BUNDESTAG },
  },
  {
    id: "rule-of-law",
    category: "Recht",
    title: "Auch der Staat ist an Recht gebunden",
    promise: "Erkennen Sie den Rechtsstaat hinter konkreten Prüfungsfragen.",
    explanation: [
      "In einem Rechtsstaat dürfen Behörden nicht einfach nach persönlicher Meinung handeln. Staatliches Handeln braucht eine rechtliche Grundlage und kann von unabhängigen Gerichten überprüft werden.",
      "Das schützt Bürgerinnen und Bürger vor Willkür. Zugleich müssen auch Einzelne die demokratisch beschlossenen Gesetze beachten.",
    ],
    memoryHook: "Recht steht über Amt und Person.",
    vocabulary: [
      { term: "Rechtsstaat", plainGerman: "Staat und Behörden sind an Recht gebunden", english: "state governed by the rule of law" },
      { term: "Willkür", plainGerman: "Entscheidung ohne sachlichen oder rechtlichen Grund", english: "arbitrariness" },
    ],
    check: {
      question: "Was schützt der Rechtsstaat?",
      options: ["Unkontrollierte Behördenmacht", "Überprüfbares Handeln nach Recht", "Herrschaft einzelner Personen"],
      correct: 1,
      why: "Rechtsstaatlichkeit bindet staatliches Handeln an Recht und eröffnet gerichtliche Kontrolle.",
    },
    source: { title: "Grundgesetz, Artikel 20", url: `${GG}art_20.html` },
  },
  {
    id: "exam-shape",
    category: "Gesellschaft und Familie",
    title: "Wie die echte Prüfung aufgebaut ist",
    promise: "Planen Sie mit dem offiziellen Format statt mit Gerüchten.",
    explanation: [
      "Der Einbürgerungstest enthält 33 Fragen: 30 allgemeine und drei zu dem Bundesland, in dem der Erstwohnsitz liegt. Für die Bearbeitung stehen 60 Minuten zur Verfügung.",
      "Bestanden ist der Test ab 17 richtigen Antworten. Das BAMF empfiehlt zur Vorbereitung den offiziellen Fragenkatalog und einen Musterfragebogen. Anker ergänzt diese Quellen durch Lernhilfen, ersetzt aber keine amtliche Auskunft.",
    ],
    memoryHook: "33 – 60 – 17: Fragen, Minuten, Punkte zum Bestehen.",
    vocabulary: [
      { term: "Erstwohnsitz", plainGerman: "der Hauptwohnsitz einer Person", english: "primary residence" },
      { term: "Musterfragebogen", plainGerman: "amtliches Beispiel für eine Prüfung", english: "sample test paper" },
    ],
    check: {
      question: "Wie viele richtige Antworten reichen zum Bestehen?",
      options: ["15", "17", "30"],
      correct: 1,
      why: "Nach den BAMF-Informationen ist der Test mit mindestens 17 von 33 richtigen Antworten bestanden.",
    },
    source: { title: "BAMF: Einbürgerungstest", url: BAMF },
  },
] as const;

export interface DailyJourneyRoute {
  lesson: CivicLesson;
  weakCategory?: string;
  questionCount: number;
  practicalTask: { id: string; title: string; body: string; sourceUrl?: string };
  daysToExam?: number;
}

export function daysUntil(examDate: string | undefined, now: number): number | undefined {
  if (!examDate) return undefined;
  const exam = new Date(`${examDate}T12:00:00`).getTime();
  if (Number.isNaN(exam)) return undefined;
  return Math.max(0, Math.ceil((exam - now) / 86_400_000));
}

export function buildDailyJourney(input: {
  cards: CardMap;
  region: Bundesland;
  completedLessonIds: readonly string[];
  completedTaskIds: readonly string[];
  examDate?: string;
  now: number;
}): DailyJourneyRoute {
  const weakCategory = weakestCategories(input.cards, input.region, input.now, 1)[0]?.category;
  const candidates = CIVIC_LESSONS.filter((lesson) => lesson.category === weakCategory);
  const uncompleted = CIVIC_LESSONS.filter((lesson) => !input.completedLessonIds.includes(lesson.id));
  const lesson = candidates.find((item) => !input.completedLessonIds.includes(item.id))
    ?? uncompleted[0]
    ?? CIVIC_LESSONS[input.completedLessonIds.length % CIVIC_LESSONS.length];
  const tasks = [
    { id: "official-sample", title: "Amtliches Format ansehen", body: "Öffnen Sie den offiziellen BAMF-Musterfragebogen einmal vor Ihrer Prüfung.", sourceUrl: BAMF },
    { id: "photo-id", title: "Ausweisdokument prüfen", body: "Notieren Sie, welches gültige Ausweisdokument mit Lichtbild Sie am Prüfungstag mitnehmen." },
    { id: "route", title: "Prüfungsweg planen", body: "Speichern Sie Ort, Beginn und Anfahrtszeit aus Ihrer persönlichen Einladung." },
    { id: "quiet-block", title: "20 Minuten schützen", body: "Reservieren Sie heute einen ungestörten Lernblock im Kalender." },
  ];
  const practicalTask = tasks.find((task) => !input.completedTaskIds.includes(task.id)) ?? tasks[0];
  const daysToExam = daysUntil(input.examDate, input.now);
  return {
    lesson,
    weakCategory,
    questionCount: daysToExam !== undefined && daysToExam <= 7 ? 12 : 6,
    practicalTask,
    ...(daysToExam !== undefined ? { daysToExam } : {}),
  };
}

export function lessonById(id: string): CivicLesson | undefined {
  return CIVIC_LESSONS.find((lesson) => lesson.id === id);
}

export function lessonForCategory(category: string): CivicLesson {
  return CIVIC_LESSONS.find((lesson) => lesson.category === category) ?? CIVIC_LESSONS[0];
}
