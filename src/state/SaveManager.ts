import { chapterQuests, chapters, drinkIds, flags, requirements, type Chapter, type Drink, type GameState, type Settings } from './GameState';
import { validatePhotoStyle } from './PhotoStyle';

export const SAVE_KEY = 'one-day-together:save:v1';
export const SETTINGS_KEY = 'one-day-together:settings:v1';

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function validateSettings(value: unknown): Settings | undefined {
  if (!record(value) || (value.locale !== 'en' && value.locale !== 'th')) return;
  if (typeof value.muted !== 'boolean' || typeof value.reducedMotion !== 'boolean') return;
  return { locale: value.locale, muted: value.muted, reducedMotion: value.reducedMotion };
}

export function validateSave(value: unknown): GameState | undefined {
  if (!record(value) || value.version !== 1 || !chapters.includes(value.chapter as Chapter)) return;
  if (!record(value.flags) || !record(value.choices)) return;
  const settings = validateSettings(value.settings);
  if (!settings) return;
  const chapter = value.chapter as Chapter;
  const allowedFlags = new Set<keyof GameState['flags']>([
    ...requirements[chapter], ...(chapter === 'ending' || chapter === 'rooftop' ? [] : chapterQuests[chapter]),
  ]);
  if (chapter !== 'airport') allowedFlags.add('photoTaken');
  const savedFlags: GameState['flags'] = {};
  for (const flag of flags) {
    const completed = value.flags[flag];
    if (completed !== undefined && typeof completed !== 'boolean') return;
    if (completed) {
      if (!allowedFlags.has(flag)) return;
      savedFlags[flag] = true;
    }
  }
  if (!requirements[chapter].every((flag) => savedFlags[flag])) return;
  const drink = value.choices.drink as Drink | undefined;
  if (drink !== undefined && !drinkIds.includes(drink)) return;
  if (Boolean(savedFlags.ordered) !== Boolean(drink) || (savedFlags.dateComplete && !savedFlags.ordered)) return;
  const photoStyle = savedFlags.photoTaken ? validatePhotoStyle(value.photoStyle) : undefined;
  return { version: 1, chapter, flags: savedFlags, choices: drink ? { drink } : {}, settings, ...(photoStyle ? { photoStyle } : {}) };
}

export class SaveManager {
  constructor(private readonly storage: () => Pick<Storage, 'getItem' | 'setItem'> = () => localStorage) {}

  read() { return validateSave(this.readValue(SAVE_KEY)); }
  settings() { return validateSettings(this.readValue(SETTINGS_KEY)); }
  write(state: GameState) { this.writeValue(SAVE_KEY, state); }
  writeSettings(settings: Settings) { this.writeValue(SETTINGS_KEY, settings); }

  private readValue(key: string): unknown {
    try {
      const value = this.storage().getItem(key);
      return value === null ? undefined : JSON.parse(value);
    } catch {
      return undefined;
    }
  }

  private writeValue(key: string, value: unknown) {
    try {
      this.storage().setItem(key, JSON.stringify(value));
    } catch {
      // Keep the in-memory checkpoint usable when storage is unavailable.
    }
  }
}
