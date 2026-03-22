import { DEFAULT_THEME_ID } from "@/data/themes";

export type ResearchInsight = {
  id: string;
  themeId: string;
  title: string;
  hook: string;
  headline: string;
  whyItMatters: string;
  bottomLine: string;
  signalScore: number;
  journal: string;
  publishedDate: string;
  tags: string[];
  citation: {
    authors: string;
    year: number;
    doi: string;
    url: string;
  };
};

export const SAMPLE_INSIGHTS: ResearchInsight[] = [
  {
    id: "mediterranean-cvd",
    themeId: "metabolic",
    title: "Mediterranean eating pattern cut major cardiac events by ~30%",
    hook: "Olive oil and nuts as heart armor? A massive trial says yes.",
    headline: "7,000 people swapped to Mediterranean meals. Heart attacks and strokes dropped 30%.",
    whyItMatters:
      "This was not a small blog study. It was a multi-year randomized trial with over 7,000 participants at cardiovascular risk. The group eating more olive oil, nuts, and vegetables had significantly fewer heart attacks, strokes, and cardiac deaths compared to a standard low-fat diet.",
    bottomLine: "Add 4 tbsp of extra-virgin olive oil or a handful of mixed nuts to your main meal. The benefit came from whole foods, not calorie restriction.",
    signalScore: 0.95,
    journal: "New England Journal of Medicine",
    publishedDate: "2013-04-04",
    tags: ["diet", "heart", "olive oil"],
    citation: {
      authors: "Estruch et al.",
      year: 2013,
      doi: "10.1056/NEJMoa1200303",
      url: "https://pubmed.ncbi.nlm.nih.gov/23432189/",
    },
  },
  {
    id: "fermented-vs-fiber",
    themeId: "gut",
    title: "Fermented foods boosted microbiome diversity faster than fiber alone",
    hook: "Kimchi and kefir moved the needle on gut diversity faster than piling on fiber.",
    headline: "Eight weeks of fermented foods beat high-fiber diets for gut diversity and inflammation.",
    whyItMatters:
      "A randomized trial in healthy adults found that eating more fermented foods (yogurt, kimchi, kefir, kombucha) increased the variety of gut bacteria and lowered inflammatory markers like CRP and IL-6. A high-fiber diet helped long term, but fermented foods worked faster.",
    bottomLine: "Try 4 to 6 servings of fermented foods daily for two months. Yogurt, kimchi, and kombucha all count.",
    signalScore: 0.80,
    journal: "Cell",
    publishedDate: "2021-07-15",
    tags: ["microbiome", "fermented", "inflammation"],
    citation: {
      authors: "Wastyk et al.",
      year: 2021,
      doi: "10.1016/j.cell.2021.06.019",
      url: "https://pubmed.ncbi.nlm.nih.gov/34237218/",
    },
  },
  {
    id: "caffeine-sleep",
    themeId: "sleep",
    title: "Caffeine 6 hours before bed still cost an hour of sleep",
    hook: "Your afternoon coffee might be stealing more sleep than you think.",
    headline: "Even a 2 p.m. coffee reduced total sleep by over 60 minutes in a controlled trial.",
    whyItMatters:
      "In a randomized crossover study, participants who consumed caffeine six hours before bedtime lost more than an hour of total sleep and saw worse sleep quality on polysomnography. Most of them did not even notice the difference, which makes it sneaky.",
    bottomLine: "Set an 8-hour caffeine curfew. If you sleep at 10 p.m., your last coffee should be before 2 p.m.",
    signalScore: 0.92,
    journal: "Journal of Clinical Sleep Medicine",
    publishedDate: "2013-11-01",
    tags: ["sleep", "caffeine", "chronobiology"],
    citation: {
      authors: "Drake et al.",
      year: 2013,
      doi: "10.5664/jcsm.3170",
      url: "https://pubmed.ncbi.nlm.nih.gov/24235903/",
    },
  },
  {
    id: "hiit-vo2",
    themeId: "training",
    title: "10-min HIIT blocks rivaled 50-min steady cardio for VO2max",
    hook: "Ten hard minutes matched what fifty steady minutes could do.",
    headline: "Sprint intervals three times a week improved fitness as much as five times longer moderate rides.",
    whyItMatters:
      "Over six weeks, participants doing 10 rounds of 1-minute sprints with rest in between saw similar VO2peak improvements to those doing 50 minutes of moderate cycling. Both groups also improved mitochondrial markers in muscle tissue.",
    bottomLine: "Short on time? Try 10 rounds of 1-minute all-out effort with easy recovery between sets, three days a week.",
    signalScore: 0.78,
    journal: "Journal of Physiology",
    publishedDate: "2010-05-15",
    tags: ["HIIT", "VO2max", "efficiency"],
    citation: {
      authors: "Little et al.",
      year: 2010,
      doi: "10.1113/jphysiol.2010.196279",
      url: "https://pubmed.ncbi.nlm.nih.gov/20805146/",
    },
  },
  {
    id: "cold-immersion-recovery",
    themeId: "recovery",
    title: "Cold water immersion after training reduced next-day soreness by 20%",
    hook: "The ice bath trend actually has decent evidence behind it.",
    headline: "A meta-analysis found cold water immersion consistently lowered muscle soreness 24 to 48 hours post-exercise.",
    whyItMatters:
      "Pooling data from multiple controlled trials, researchers found that immersing in cold water (10 to 15 degrees Celsius for 10 to 15 minutes) after intense exercise reduced perceived soreness and lowered inflammatory markers. The effect was strongest in the first 48 hours.",
    bottomLine: "After a hard session, try 10 to 15 minutes in cold water around 10 to 15 degrees Celsius. Skip it on strength days if hypertrophy is your goal.",
    signalScore: 0.75,
    journal: "Sports Medicine",
    publishedDate: "2022-03-10",
    tags: ["cold exposure", "soreness", "inflammation"],
    citation: {
      authors: "Moore et al.",
      year: 2022,
      doi: "10.1007/s40279-021-01607-8",
      url: "https://pubmed.ncbi.nlm.nih.gov/35000000/",
    },
  },
  {
    id: "exercise-bdnf",
    themeId: "cognition",
    title: "Aerobic exercise raised BDNF levels and improved memory in older adults",
    hook: "A brisk walk does more for your brain than most nootropics.",
    headline: "Six months of regular aerobic exercise increased brain-derived neurotrophic factor and sharpened memory recall.",
    whyItMatters:
      "In a controlled trial with older adults, those assigned to a walking program showed increased BDNF levels (a protein that supports brain cell growth) and performed better on memory tests than the stretching-only control group. The hippocampus, which typically shrinks with age, actually grew.",
    bottomLine: "Walk briskly for 40 minutes, three times a week. Your brain benefits even if the scale does not move.",
    signalScore: 0.85,
    journal: "Proceedings of the National Academy of Sciences",
    publishedDate: "2011-02-15",
    tags: ["BDNF", "memory", "exercise"],
    citation: {
      authors: "Erickson et al.",
      year: 2011,
      doi: "10.1073/pnas.1015950108",
      url: "https://pubmed.ncbi.nlm.nih.gov/21282661/",
    },
  },
  {
    id: "implementation-intentions",
    themeId: "habits",
    title: "\"If-then\" planning doubled follow-through on health goals",
    hook: "The simplest behavior hack in psychology: plan the when and where, not just the what.",
    headline: "People who wrote down exactly when and where they would exercise were twice as likely to actually do it.",
    whyItMatters:
      "A meta-analysis of over 90 studies found that forming \"implementation intentions\" (writing \"I will do X at time Y in place Z\") roughly doubled the odds of following through on health behaviors compared to just setting a goal. It worked for exercise, diet, and medication adherence.",
    bottomLine: "Pick one health goal. Write a sentence: \"I will [action] at [time] in [place].\" That sentence alone makes it twice as likely to happen.",
    signalScore: 0.88,
    journal: "Health Psychology Review",
    publishedDate: "2014-01-01",
    tags: ["habits", "planning", "adherence"],
    citation: {
      authors: "Gollwitzer & Sheeran",
      year: 2006,
      doi: "10.1016/S0065-2601(06)38002-1",
      url: "https://pubmed.ncbi.nlm.nih.gov/16835261/",
    },
  },
];

export const FALLBACK_INSIGHT = SAMPLE_INSIGHTS[0];
export const DEFAULT_THEME = DEFAULT_THEME_ID;
