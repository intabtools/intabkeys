import type { HistoryRecord } from '../../platform/storage/historyDb.ts';

export function computeHistoryStats(records: readonly HistoryRecord[]) {
  let speed = 0,
    accuracy = 0;
  const bests = new Map<string, HistoryRecord>();
  const languages = new Map<string, { language: string; sessions: number; bestWpm: number }>();
  for (const row of records) {
    speed += row.wpm;
    accuracy += row.accuracy;
    const group = languages.get(row.language) ?? {
      language: row.language,
      sessions: 0,
      bestWpm: 0,
    };
    group.sessions++;
    languages.set(row.language, group);
    if (!row.personalBestEligible) continue;
    group.bestWpm = Math.max(group.bestWpm, row.wpm);
    const best = bests.get(row.pbKey);
    if (!best || row.wpm > best.wpm || (row.wpm === best.wpm && row.accuracy > best.accuracy))
      bests.set(row.pbKey, row);
  }
  const eligible = records
    .filter((row) => row.personalBestEligible)
    .sort((a, b) => b.completedAt - a.completedAt);
  const counts = new Map<string, number>();
  for (const row of eligible) counts.set(row.pbKey, (counts.get(row.pbKey) ?? 0) + 1);
  const recent = eligible.find((row) => (counts.get(row.pbKey) ?? 0) > 1);
  const progression = recent
    ? eligible
        .filter((row) => row.pbKey === recent.pbKey)
        .slice(0, 5)
        .reverse()
    : [];
  return {
    totalSessions: records.length,
    avgWpm: speed / (records.length || 1),
    avgAccuracy: accuracy / (records.length || 1),
    personalBests: [...bests.values()].sort((a, b) => b.wpm - a.wpm),
    byLanguage: [...languages.values()],
    progression,
  };
}
