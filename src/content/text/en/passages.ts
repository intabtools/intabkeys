import type { TextItem } from '../../types.ts';

const ORIGINAL = { author: 'InTab Keys', license: 'original' } as const;

export const ENGLISH_SENTENCES: readonly TextItem[] = [
  {
    id: 'en-s-01',
    difficulty: 'easy',
    text: 'Morning light moved slowly across the wooden desk while the kettle began to hum.',
    attribution: ORIGINAL,
  },
  {
    id: 'en-s-02',
    difficulty: 'easy',
    text: 'Keep your wrists relaxed and let each finger return lightly to its home key.',
    attribution: ORIGINAL,
  },
  {
    id: 'en-s-03',
    difficulty: 'easy',
    text: 'A calm pace builds steady accuracy much faster than rushing through every word.',
    attribution: ORIGINAL,
  },
  {
    id: 'en-s-04',
    difficulty: 'easy',
    text: 'The small library down the street opens early on rainy autumn mornings.',
    attribution: ORIGINAL,
  },
  {
    id: 'en-s-05',
    difficulty: 'normal',
    text: 'Reliable notes save time later, especially when you revisit a project after several months.',
    attribution: ORIGINAL,
  },
  {
    id: 'en-s-06',
    difficulty: 'normal',
    text: 'Good tools stay quiet in the background so your attention remains on the work in front of you.',
    attribution: ORIGINAL,
  },
  {
    id: 'en-s-07',
    difficulty: 'normal',
    text: 'Before changing a complex system, write down what you expect to happen and how to measure it.',
    attribution: ORIGINAL,
  },
  {
    id: 'en-s-08',
    difficulty: 'normal',
    text: 'Short, focused practice sessions every day usually outperform rare marathon drills on weekends.',
    attribution: ORIGINAL,
  },
  {
    id: 'en-s-09',
    difficulty: 'hard',
    text: 'Accuracy deteriorates subtly whenever anticipation outpaces reading, turning familiar endings into careless transpositions.',
    attribution: ORIGINAL,
  },
  {
    id: 'en-s-10',
    difficulty: 'hard',
    text: 'Independent verification distinguishes assumptions that merely sound reasonable from conclusions supported by reproducible evidence.',
    attribution: ORIGINAL,
  },
  {
    id: 'en-s-11',
    difficulty: 'hard',
    text: 'Clear documentation lowers cognitive overhead for newcomers who must diagnose unfamiliar behavior without historical context.',
    attribution: ORIGINAL,
  },
  {
    id: 'en-s-12',
    difficulty: 'expert',
    text: 'Asynchronous orchestration requires deterministic boundaries; otherwise, transient latency spikes silently corrupt state reconciliation across concurrent consumers.',
    attribution: ORIGINAL,
  },
  {
    id: 'en-s-13',
    difficulty: 'expert',
    text: 'Typographical consistency, predictable keyboard navigation, and unhurried visual hierarchy collectively distinguish resilient utilities from cluttered interfaces.',
    attribution: ORIGINAL,
  },
  {
    id: 'en-s-14',
    difficulty: 'expert',
    text: 'Lexicographical sorting, Unicode canonical equivalence, and grapheme segmentation prevent subtle off-by-one discrepancies during multilingual text processing.',
    attribution: ORIGINAL,
  },
  {
    id: 'en-s-15',
    difficulty: 'easy',
    text: 'Place both hands lightly on the desk and take a slow breath before starting the next round.',
    attribution: ORIGINAL,
  },
  {
    id: 'en-s-16',
    difficulty: 'easy',
    text: 'Clear labels make every button easier to understand the very first time you open a page.',
    attribution: ORIGINAL,
  },
  {
    id: 'en-s-17',
    difficulty: 'normal',
    text: 'Reading slightly ahead of your fingers helps you keep a smooth tempo across longer phrases.',
    attribution: ORIGINAL,
  },
  {
    id: 'en-s-18',
    difficulty: 'normal',
    text: 'A short walk between study blocks often brings better focus than staring at the same screen.',
    attribution: ORIGINAL,
  },
  {
    id: 'en-s-19',
    difficulty: 'hard',
    text: 'Consistent spacing, predictable feedback, and honest metrics let learners diagnose hesitation without guessing.',
    attribution: ORIGINAL,
  },
  {
    id: 'en-s-20',
    difficulty: 'expert',
    text: 'Deterministic state machines simplify regression testing because identical inputs reliably reproduce identical transitions across every environment.',
    attribution: ORIGINAL,
  },
];

export const ENGLISH_PARAGRAPHS: readonly TextItem[] = [
  {
    id: 'en-p-01',
    difficulty: 'easy',
    text: 'Every craft begins with simple habits repeated carefully. When learning to type without looking at the keys, speed should wait behind comfort and accuracy. Sit upright, rest your feet flat on the floor, and glance ahead by one or two words so your hands move in a smooth rhythm.',
    attribution: ORIGINAL,
  },
  {
    id: 'en-p-02',
    difficulty: 'easy',
    text: 'A notebook on a clean desk invites clear thinking. Writing short summaries in your own words helps you spot gaps early before they become confusion. Whether you are preparing for a test or planning a week of errands, plain sentences are easier to read and remember.',
    attribution: ORIGINAL,
  },
  {
    id: 'en-p-03',
    difficulty: 'normal',
    text: 'Software that respects privacy feels noticeably lighter to use. There are no pop-up banners competing for attention, no background accounts waiting to be verified, and no hidden network requests sending notes to distant servers. When everything runs directly on your device, tools open immediately and keep working wherever you happen to be.',
    attribution: ORIGINAL,
  },
  {
    id: 'en-p-04',
    difficulty: 'normal',
    text: 'Progress rarely follows a straight line. Some afternoons feel effortless, while others bring extra typos on keys you normally strike cleanly. Instead of forcing faster speed through tension, pause for one breath, notice which letters cause hesitation, and return to an even tempo that keeps errors low.',
    attribution: ORIGINAL,
  },
  {
    id: 'en-p-05',
    difficulty: 'hard',
    text: 'Maintainable engineering favors explicit boundaries and modest complexity over clever abstractions. A reader encountering a module for the first time should be able to trace inputs, transformations, and failure modes without memorizing hidden side effects. Whenever behavior changes, concise automated tests preserve the contract so future refinements remain safe and straightforward.',
    attribution: ORIGINAL,
  },
  {
    id: 'en-p-06',
    difficulty: 'expert',
    text: 'Measuring typing performance accurately involves more than dividing character counts by elapsed clock time. Grapheme clusters, canonically equivalent accented characters, corrected mistakes, and accidental pauses all influence whether a score reflects genuine fluency. Distinguishing manual keystrokes from assisted input ensures that comparisons remain trustworthy across practice sessions and configuration presets.',
    attribution: ORIGINAL,
  },
  {
    id: 'en-p-07',
    difficulty: 'normal',
    text: 'Good lighting and a comfortable chair matter more than most people expect during long typing sessions. Adjusting your screen height so your neck stays neutral reduces fatigue and keeps your eyes steady on the line ahead. Small practical changes add up quietly over weeks of daily work.',
    attribution: ORIGINAL,
  },
  {
    id: 'en-p-08',
    difficulty: 'hard',
    text: 'Building reliable software requires balancing immediate utility against long-term clarity. Every extra option added to a toolbar competes for attention, so strong interfaces hide irrelevant controls until the user actually needs them. Clear defaults let people begin working immediately while advanced configuration stays close at hand.',
    attribution: ORIGINAL,
  },
];

/** Formal, original passages designed for generic timed exam-style practice. */
export const ENGLISH_EXAM_PASSAGES: readonly TextItem[] = [
  {
    id: 'en-e-01',
    difficulty: 'normal',
    text: 'Public libraries play a quiet but essential role in local communities. Beyond lending books, they provide reliable desks, quiet reading rooms, and open access to reference materials for students, researchers, and job seekers alike. In an era filled with constant notifications, a shared space dedicated to uninterrupted study remains genuinely valuable. Staff members help visitors locate accurate information, evaluate sources carefully, and navigate unfamiliar forms without pressure. Maintaining these institutions requires steady civic investment, thoughtful scheduling, and a commitment to welcoming every resident equally regardless of background or income.',
    attribution: ORIGINAL,
  },
  {
    id: 'en-e-02',
    difficulty: 'hard',
    text: 'Urban transit planning balances capacity, reliability, and accessibility across neighborhoods that grow at uneven rates. Frequent buses and well-lit pedestrian crossings often deliver broader everyday benefit than isolated showcase projects because they reduce waiting times for commuters travelling during both peak and off-peak hours. Clear timetables, consistent fare structures, and accurate signage lower hesitation for first-time riders and older passengers. When planners measure performance using real travel times from door to door rather than theoretical peak speeds alone, investments tend to produce steadier reductions in congestion, noise, and household transport costs over several decades.',
    attribution: ORIGINAL,
  },
];

/** Verified public-domain historical quotations. */
export const ENGLISH_QUOTES: readonly TextItem[] = [
  {
    id: 'en-q-01',
    difficulty: 'easy',
    text: 'Well begun is half done.',
    attribution: { author: 'Aristotle', license: 'public-domain' },
  },
  {
    id: 'en-q-02',
    difficulty: 'easy',
    text: 'Little by little does the trick.',
    attribution: { author: 'Aesop', license: 'public-domain' },
  },
  {
    id: 'en-q-03',
    difficulty: 'easy',
    text: 'Our life is frittered away by detail. Simplify, simplify.',
    attribution: {
      author: 'Henry David Thoreau',
      source: 'Walden (1854)',
      license: 'public-domain',
    },
  },
  {
    id: 'en-q-04',
    difficulty: 'normal',
    text: 'An investment in knowledge pays the best interest.',
    attribution: { author: 'Benjamin Franklin', license: 'public-domain' },
  },
  {
    id: 'en-q-05',
    difficulty: 'normal',
    text: 'Nothing in life is to be feared, it is only to be understood. Now is the time to understand more, so that we may fear less.',
    attribution: { author: 'Marie Curie', license: 'public-domain' },
  },
  {
    id: 'en-q-06',
    difficulty: 'normal',
    text: 'The happiness of your life depends upon the quality of your thoughts.',
    attribution: { author: 'Marcus Aurelius', source: 'Meditations', license: 'public-domain' },
  },
  {
    id: 'en-q-07',
    difficulty: 'hard',
    text: 'It is not that we have a short time to live, but that we waste a lot of it.',
    attribution: {
      author: 'Seneca',
      source: 'On the Shortness of Life',
      license: 'public-domain',
    },
  },
  {
    id: 'en-q-08',
    difficulty: 'hard',
    text: 'I never am really satisfied that I understand anything; because, understand it well as I may, my comprehension can only be an infinitesimal fraction of all I want to understand.',
    attribution: { author: 'Ada Lovelace', license: 'public-domain' },
  },
  {
    id: 'en-q-09',
    difficulty: 'normal',
    text: 'Simplicity is the ultimate sophistication? No: clarity is kindness to the reader.',
    attribution: ORIGINAL,
  },
];
