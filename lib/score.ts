export type Pilot = { name: string; score: number; you?: boolean; cast?: boolean };
/** Everyone who has flown on this device, best first. */
export type Board = { pilots: Pilot[]; best: number | null };

/** So that the first guest already has somebody to beat. */
export const CAST: Pilot[] = [
  { name: "The bride", score: 75000, cast: true },
  { name: "Grandma", score: 30000, cast: true },
  { name: "The groom", score: 12000, cast: true },
  { name: "Captain Duck", score: 4000, cast: true },
  { name: "The best man", score: 300, cast: true },
];

/** The name of a rival in the middle of a sentence. */
export const cited = ({ name, cast }: Pilot) => (cast ? name.replace(/^The /, "the ") : name);

// A guest goes ahead of a character with the same score.
const byScore = (a: Pilot, b: Pilot) => b.score - a.score || Number(!!a.cast) - Number(!!b.cast);

export function toBoard(scores: [name: string, score: number][], you: string): Board {
  const guests: Pilot[] = scores.map(([name, score]) => ({ name, score, ...(name === you && { you: true }) }));
  return { pilots: [...guests, ...CAST].sort(byScore), best: scores.find(([name]) => name === you)?.[1] ?? null };
}

const KEY = "scores";
/** What this session has seen, for browsers that refuse to store anything. */
let scores: [string, number][] = [];
const recall = () => {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (Array.isArray(kept)) scores = kept.filter((row) => typeof row?.[0] === "string" && Number.isFinite(row[1]));
  } catch {}
  return scores;
};
export const readBoard = (you: string) => toBoard(recall(), you);

/** Keeps the best flight of each name. */
export function saveScore(you: string, score: number): Board {
  const best = Math.max(score, recall().find(([name]) => name === you)?.[1] ?? 0);
  scores = [...scores.filter(([name]) => name !== you), [you, best]];
  try {
    localStorage.setItem(KEY, JSON.stringify(scores));
  } catch {}
  return toBoard(scores, you);
}

/** The top of the board or, for a guest further down, its first places and the guest between two neighbours. */
export function podium(pilots: Pilot[], size = 5): { rank: number; pilot: Pilot }[] {
  const ranked = pilots.map((pilot, i) => ({ rank: i + 1, pilot }));
  const mine = pilots.findIndex((pilot) => pilot.you);
  if (mine < size - 1) return ranked.slice(0, size);
  const around = ranked.slice(mine - 1, mine + 2);
  return [...ranked.slice(0, size - around.length), ...around];
}

/** The next one to overtake: the lowest score above this one. */
export const rivalOf = (pilots: Pilot[], score: number) => pilots.filter((pilot) => !pilot.you && pilot.score > score).pop();
