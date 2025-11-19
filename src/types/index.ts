// Core Pair type - the canonical data shape for all games
export type Difficulty = 'easy' | 'med' | 'hard';

export interface PairMeta {
  sourceId: string;
  page?: number;
  tags?: string[];
  difficulty?: Difficulty;
  distractors?: string[];
  hint?: string;
  language?: string;
}

export interface Pair {
  id: string;
  left: string;
  right: string;
  meta?: PairMeta;
}

// Database types
export interface Source {
  id: string;
  user_id: string;
  name: string;
  mime: string;
  storage_path: string;
  text_long: string;
  created_at: string;
}

export interface Dataset {
  id: string;
  source_id: string;
  user_id: string;
  title: string;
  meta: Record<string, unknown>;
  created_at: string;
  pairs_count?: number;
}

export interface Progress {
  user_id: string;
  pair_id: string;
  bucket: number;
  last_seen: string;
  accuracy: number;
  attempts: number;
}

// Game types
export type GameType =
  | 'flashcards'
  | 'matching'
  | 'study-table'
  | 'crossword'
  | 'fill-blanks'
  | 'quiz'
  | 'test'
  | 'snowman'
  | 'study-stack';

export interface GameSession {
  id: string;
  game: GameType;
  dataset_id: string;
  user_id: string;
  started_at: string;
  ended_at?: string;
  score?: number;
  total?: number;
}

// API types
export interface UploadResponse {
  sourceId: string;
}

export interface ExtractRequest {
  sourceId: string;
  mode?: 'default' | 'cloze' | 'quiz';
  languageHint?: string;
}

export interface ExtractResponse {
  datasetId: string;
}

export interface SessionStartRequest {
  game: GameType;
  datasetId: string;
  filters?: {
    tags?: string[];
    difficulty?: Difficulty[];
    search?: string;
  };
}

export interface SessionSubmitRequest {
  sessionId: string;
  pairId: string;
  correct: boolean;
  timeMs?: number;
}

// User types
export interface User {
  id: string;
  email: string;
  created_at: string;
}
