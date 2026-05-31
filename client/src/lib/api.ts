const SESSION_KEY = 'wordle_session_id';
const COLORBLIND_KEY = 'wordle_colorblind';

export type AbVariant = 'control' | 'variant';
export type LetterResult = 'correct' | 'present' | 'absent' | 'empty';
export type GameStatus = 'in_progress' | 'won' | 'lost';

export interface GuessCell {
  letter: string;
  result: LetterResult;
}

export interface GameState {
  id: string;
  puzzleDate: string;
  hardMode: boolean;
  status: GameStatus;
  guesses: string[];
  guessCount: number;
  targetWord?: string;
}

export interface Streak {
  current_streak: number;
  max_streak: number;
  games_played: number;
  games_won: number;
}

export interface SessionResponse {
  sessionId: string;
  variant: AbVariant;
  puzzleDate: string;
  game: GameState;
  streak: Streak | null;
}

export interface GuessResponse {
  result: { letter: string; result: LetterResult }[];
  game: GameState;
  streak: Streak | null;
  won: boolean;
  lost: boolean;
}

export interface AbStats {
  variant: AbVariant;
  sessions: number;
  completions: number;
  completion_rate: number;
  avg_guesses_on_win: number;
}

const API_BASE = '/api';

function getSessionId(): string | null {
  return localStorage.getItem(SESSION_KEY);
}

function setSessionId(id: string) {
  localStorage.setItem(SESSION_KEY, id);
}

export function getColorblindMode(): boolean {
  return localStorage.getItem(COLORBLIND_KEY) === 'true';
}

export function setColorblindMode(enabled: boolean) {
  localStorage.setItem(COLORBLIND_KEY, String(enabled));
}

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const sessionId = getSessionId();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (sessionId) headers['x-session-id'] = sessionId;

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error ?? 'Request failed');
  }
  return data as T;
}

export async function initSession(): Promise<SessionResponse> {
  const data = await apiFetch<SessionResponse>('/session');
  setSessionId(data.sessionId);
  return data;
}

export async function submitGuess(word: string, hardMode: boolean): Promise<GuessResponse> {
  return apiFetch<GuessResponse>('/guess', {
    method: 'POST',
    body: JSON.stringify({ word, hardMode }),
  });
}

export async function updateSettings(hardMode: boolean) {
  return apiFetch<{ game: GameState }>('/settings', {
    method: 'POST',
    body: JSON.stringify({ hardMode }),
  });
}

export async function fetchAbStats(): Promise<{ experiment: string; stats: AbStats[] }> {
  return apiFetch('/stats/ab');
}

export const KEYBOARD_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACK'],
] as const;

export const MAX_GUESSES = 6;
export const WORD_LENGTH = 5;
