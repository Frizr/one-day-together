export const chapters = ['airport', 'cafe', 'home', 'rooftop', 'ending'] as const;
const progressFlags = ['reunion', 'ordered', 'dateComplete', 'mealComplete', 'endingUnlocked'] as const;
export const flags = [...progressFlags, 'photoTaken'] as const;
export const drinkIds = ['tea', 'coffee'] as const;

export type Chapter = typeof chapters[number];
export type WorldChapter = Exclude<Chapter, 'ending'>;
export type Flag = typeof flags[number];
export type Drink = typeof drinkIds[number];
export type Locale = 'en' | 'th';

export interface Settings {
  locale: Locale;
  muted: boolean;
  reducedMotion: boolean;
}

export interface GameState {
  version: 1;
  chapter: Chapter;
  flags: Partial<Record<Flag, true>>;
  choices: { drink?: Drink };
  photoStyle?: PhotoStyle;
  settings: Settings;
}

export const requirements: Record<Chapter, readonly Flag[]> = {
  airport: [],
  cafe: ['reunion'],
  home: ['reunion', 'ordered', 'dateComplete'],
  rooftop: ['reunion', 'ordered', 'dateComplete', 'mealComplete'],
  ending: progressFlags,
};

export const chapterQuests: Record<WorldChapter, readonly Flag[]> = {
  airport: ['reunion'], cafe: ['ordered', 'dateComplete'], home: ['mealComplete'], rooftop: ['endingUnlocked'],
};

export function newGame(settings: Settings): GameState {
  return { version: 1, chapter: 'airport', flags: {}, choices: {}, settings: { ...settings } };
}

export function finishQuest(state: GameState, flag: Flag, drink?: Drink): boolean {
  if (state.chapter === 'ending' || !chapterQuests[state.chapter].includes(flag) || state.flags[flag]) return false;
  if (flag === 'dateComplete' && !state.flags.ordered) return false;
  if (flag === 'ordered') {
    if (!drink) return false;
    state.choices.drink = drink;
  }
  state.flags[flag] = true;
  return true;
}

export function enterChapter(state: GameState, next: Chapter): boolean {
  if (chapters.indexOf(next) !== chapters.indexOf(state.chapter) + 1) return false;
  if (!requirements[next].every((flag) => state.flags[flag])) return false;
  state.chapter = next;
  return true;
}

export function objective(state: GameState): string {
  switch (state.chapter) {
    case 'airport': return state.flags.reunion ? 'airport.after' : 'airport.before';
    case 'cafe':
      if (state.flags.dateComplete) return 'cafe.after';
      return state.flags.ordered ? 'cafe.sit' : 'cafe.before';
    case 'home': return state.flags.mealComplete ? 'home.after' : 'home.before';
    case 'rooftop': return 'rooftop.before';
    case 'ending': return '';
  }
}
import type { PhotoStyle } from './PhotoStyle';
