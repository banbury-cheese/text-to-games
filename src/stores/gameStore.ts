import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import type { GameType, Pair } from '@/types';

interface GameState {
  // Session info
  sessionId: string | null;
  gameType: GameType | null;
  isPlaying: boolean;

  // Game data
  gamePairs: Pair[];
  currentIndex: number;
  shuffledOrder: number[];

  // Progress
  score: number;
  totalAnswered: number;
  correctAnswers: number;
  incorrectAnswers: number;
  streak: number;
  bestStreak: number;

  // Timer
  startTime: number | null;
  elapsedTime: number;

  // UI state
  showAnswer: boolean;
  isAnimating: boolean;

  // Actions
  startGame: (type: GameType, pairs: Pair[], sessionId: string) => void;
  endGame: () => void;
  nextItem: () => void;
  previousItem: () => void;
  goToItem: (index: number) => void;
  recordAnswer: (correct: boolean) => void;
  toggleAnswer: () => void;
  setAnimating: (animating: boolean) => void;
  updateTime: () => void;
  shufflePairs: () => void;
  resetProgress: () => void;
}

function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export const useGameStore = create<GameState>()(
  devtools(
    (set, get) => ({
      sessionId: null,
      gameType: null,
      isPlaying: false,

      gamePairs: [],
      currentIndex: 0,
      shuffledOrder: [],

      score: 0,
      totalAnswered: 0,
      correctAnswers: 0,
      incorrectAnswers: 0,
      streak: 0,
      bestStreak: 0,

      startTime: null,
      elapsedTime: 0,

      showAnswer: false,
      isAnimating: false,

      startGame: (type, pairs, sessionId) => {
        const shuffledOrder = shuffleArray(pairs.map((_, i) => i));
        set({
          sessionId,
          gameType: type,
          isPlaying: true,
          gamePairs: pairs,
          currentIndex: 0,
          shuffledOrder,
          score: 0,
          totalAnswered: 0,
          correctAnswers: 0,
          incorrectAnswers: 0,
          streak: 0,
          bestStreak: 0,
          startTime: Date.now(),
          elapsedTime: 0,
          showAnswer: false,
          isAnimating: false,
        });
      },

      endGame: () => {
        set({
          isPlaying: false,
          sessionId: null,
        });
      },

      nextItem: () => {
        const { currentIndex, gamePairs } = get();
        if (currentIndex < gamePairs.length - 1) {
          set({
            currentIndex: currentIndex + 1,
            showAnswer: false,
          });
        }
      },

      previousItem: () => {
        const { currentIndex } = get();
        if (currentIndex > 0) {
          set({
            currentIndex: currentIndex - 1,
            showAnswer: false,
          });
        }
      },

      goToItem: (index) => {
        const { gamePairs } = get();
        if (index >= 0 && index < gamePairs.length) {
          set({
            currentIndex: index,
            showAnswer: false,
          });
        }
      },

      recordAnswer: (correct) => {
        const { streak, bestStreak, correctAnswers, incorrectAnswers, totalAnswered } = get();

        if (correct) {
          const newStreak = streak + 1;
          set({
            score: get().score + (correct ? 10 : 0),
            totalAnswered: totalAnswered + 1,
            correctAnswers: correctAnswers + 1,
            streak: newStreak,
            bestStreak: Math.max(bestStreak, newStreak),
          });
        } else {
          set({
            totalAnswered: totalAnswered + 1,
            incorrectAnswers: incorrectAnswers + 1,
            streak: 0,
          });
        }
      },

      toggleAnswer: () => {
        set({ showAnswer: !get().showAnswer });
      },

      setAnimating: (isAnimating) => set({ isAnimating }),

      updateTime: () => {
        const { startTime } = get();
        if (startTime) {
          set({ elapsedTime: Date.now() - startTime });
        }
      },

      shufflePairs: () => {
        const { gamePairs } = get();
        const shuffledOrder = shuffleArray(gamePairs.map((_, i) => i));
        set({ shuffledOrder, currentIndex: 0 });
      },

      resetProgress: () => {
        set({
          score: 0,
          totalAnswered: 0,
          correctAnswers: 0,
          incorrectAnswers: 0,
          streak: 0,
          bestStreak: 0,
          currentIndex: 0,
          showAnswer: false,
        });
      },
    }),
    { name: 'game-store' }
  )
);

// Selectors
export const selectCurrentPair = (state: GameState) => {
  const { gamePairs, shuffledOrder, currentIndex } = state;
  if (gamePairs.length === 0) return null;
  return gamePairs[shuffledOrder[currentIndex]];
};

export const selectProgress = (state: GameState) => ({
  current: state.currentIndex + 1,
  total: state.gamePairs.length,
  percentage: state.gamePairs.length > 0
    ? Math.round(((state.currentIndex + 1) / state.gamePairs.length) * 100)
    : 0,
});

export const selectAccuracy = (state: GameState) => {
  if (state.totalAnswered === 0) return 0;
  return Math.round((state.correctAnswers / state.totalAnswered) * 100);
};
