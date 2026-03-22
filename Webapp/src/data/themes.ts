export type WellnessTheme = {
  id: string;
  label: string;
  description: string;
  icon: string;
  emoji: string;
  color: string;
  query: string;
  keywords: string[];
};

export const WELLNESS_THEMES: WellnessTheme[] = [
  {
    id: "metabolic",
    label: "Metabolic Nutrition",
    description: "Diet quality, glycemic control, micronutrients",
    icon: "Apple",
    emoji: "🔥",
    color: "#ef4444",
    query:
      "(diet quality OR glycemic control OR micronutrient) AND (clinical trial OR randomized OR metabolic)",
    keywords: ["glycemic", "insulin", "micronutrient", "diet quality"],
  },
  {
    id: "gut",
    label: "Gut & Microbiome",
    description: "Prebiotics, probiotics, gut-brain axis",
    icon: "Scan",
    emoji: "🦠",
    color: "#22c55e",
    query:
      "(gut microbiome OR prebiotic OR probiotic OR gut-brain axis) AND (clinical trial OR intervention OR microbiota)",
    keywords: ["microbiome", "probiotic", "fermented", "gut-brain"],
  },
  {
    id: "sleep",
    label: "Sleep & Circadian",
    description: "Sleep hygiene, chronotherapy, REM/NREM",
    icon: "Moon",
    emoji: "🌙",
    color: "#6366f1",
    query:
      "(sleep hygiene OR chronotherapy OR circadian rhythm OR REM sleep OR NREM) AND (intervention OR trial)",
    keywords: ["sleep", "circadian", "melatonin", "chronotype"],
  },
  {
    id: "training",
    label: "Training",
    description: "Resistance, endurance, HIIT periodization",
    icon: "Activity",
    emoji: "💪",
    color: "#f59e0b",
    query:
      "(resistance training OR endurance OR HIIT OR periodization) AND (performance OR hypertrophy OR VO2max)",
    keywords: ["strength", "HIIT", "periodization", "VO2max"],
  },
  {
    id: "recovery",
    label: "Recovery",
    description: "Inflammation, HRV, thermal exposure",
    icon: "ThermometerSun",
    emoji: "🧊",
    color: "#06b6d4",
    query:
      "(exercise recovery OR inflammation OR heart rate variability OR cold water immersion OR sauna) AND (biomarker OR performance)",
    keywords: ["recovery", "inflammation", "HRV", "cryotherapy"],
  },
  {
    id: "cognition",
    label: "Cognition",
    description: "Neuroplasticity, executive function, focus",
    icon: "Brain",
    emoji: "🧠",
    color: "#a855f7",
    query:
      "(neuroplasticity OR executive function OR cognitive enhancement OR BDNF) AND (intervention OR trial OR nutrition OR exercise)",
    keywords: ["focus", "memory", "neuroplasticity", "BDNF"],
  },
  {
    id: "habits",
    label: "Habit Design",
    description: "Behavior change, adherence, self-regulation",
    icon: "Target",
    emoji: "🎯",
    color: "#ec4899",
    query:
      "(behavior change OR habit formation OR dietary adherence OR self-regulation) AND (intervention OR nudge OR randomized)",
    keywords: ["habits", "adherence", "behavior", "nudge"],
  },
];

export const DEFAULT_THEME_ID = WELLNESS_THEMES[0].id;
