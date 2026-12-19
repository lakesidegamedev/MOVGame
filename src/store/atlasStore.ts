import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface AtlasRecord {
  scenarioId: string;
  country: string;
  plays: number;
  wins: number;
  bestMarginPts: number;
  bestDifficulty: "easy" | "normal" | "hard";
  lastPlayedAt: number;
}

const DIFF_RANK: Record<"easy" | "normal" | "hard", number> = {
  easy: 1,
  normal: 2,
  hard: 3,
};

interface AtlasState {
  records: Record<string, AtlasRecord>;
  recordResult: (entry: {
    scenarioId: string;
    country: string;
    won: boolean;
    marginPts: number;
    difficulty: "easy" | "normal" | "hard";
  }) => void;
}

export const useAtlasStore = create<AtlasState>()(
  persist(
    (set) => ({
      records: {},
      recordResult: ({ scenarioId, country, won, marginPts, difficulty }) =>
        set((state) => {
          const prev = state.records[scenarioId];
          const bestDifficulty = !prev
            ? difficulty
            : won && DIFF_RANK[difficulty] > DIFF_RANK[prev.bestDifficulty]
              ? difficulty
              : prev.bestDifficulty;
          return {
            records: {
              ...state.records,
              [scenarioId]: {
                scenarioId,
                country,
                plays: (prev?.plays ?? 0) + 1,
                wins: (prev?.wins ?? 0) + (won ? 1 : 0),
                bestMarginPts: prev ? Math.max(prev.bestMarginPts, marginPts) : marginPts,
                bestDifficulty,
                lastPlayedAt: Date.now(),
              },
            },
          };
        }),
    }),
    { name: "mov-electoral-atlas-v1" },
  ),
);
