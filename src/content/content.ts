import en from './locales/en.json';
import th from './locales/th.json';
import dialogues from './story.json';
import portraitLayout from './portraits.json';
import { partnerSpriteUrl, playerSpriteUrl, profile, voiceUrl } from 'virtual:couple-local';
import type { Flag, Locale } from '../state/GameState';

export type Speaker = 'player' | 'partner' | 'npc' | 'narrator';
export type Expression = 'neutral' | 'smile' | 'shy' | 'soft' | 'surprised';
export type DialogueId = keyof typeof dialogues;

interface PersonalContent {
  player?: string;
  partner?: string;
  anniversary?: string;
  favorites?: { tea?: string; coffee?: string; meal?: string };
  memories?: { label: string; url: string }[];
  ending?: { message?: string; transcript?: string };
}

const safeText = (value: unknown) => typeof value === 'string' ? value.trim() : '';
const local = (profile ?? {}) as PersonalContent;

function validMemory(value: unknown): value is { label: string; url: string } {
  if (typeof value !== 'object' || !value || !('label' in value) || !('url' in value)) return false;
  if (!safeText(value.label) || typeof value.url !== 'string') return false;
  try {
    const url = new URL(value.url);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}

export const couple = {
  player: safeText(local.player),
  partner: safeText(local.partner),
  anniversary: safeText(local.anniversary),
  favorites: {
    tea: safeText(local.favorites?.tea),
    coffee: safeText(local.favorites?.coffee),
    meal: safeText(local.favorites?.meal),
  },
  memories: Array.isArray(local.memories) ? local.memories.filter(validMemory) : [],
  sprites: { player: playerSpriteUrl, partner: partnerSpriteUrl },
  ending: { message: safeText(local.ending?.message), transcript: safeText(local.ending?.transcript), voiceUrl },
};

export function translate(
  locale: Locale,
  key: string,
  values: Record<string, string> = {},
  dictionaries: Record<Locale, Readonly<Record<string, string>>> = { en, th },
) {
  const text = dictionaries[locale][key] ?? dictionaries.en[key] ?? key;
  return text.replace(/\{(\w+)\}/g, (match, name: string) => values[name] ?? match);
}

export function dialogue(id: DialogueId): { lines: [Speaker, string, Expression][]; flag: Flag } {
  return dialogues[id] as { lines: [Speaker, string, Expression][]; flag: Flag };
}

export function portraitPosition(speaker: Speaker, expression: Expression) {
  const { speakers, expressions } = portraitLayout;
  const row = speakers.indexOf(speaker);
  if (row < 0) return;
  const column = expressions.indexOf(expression);
  return `${100 * Math.max(0, column) / (expressions.length - 1)}% ${100 * row / (speakers.length - 1)}%`;
}

export const assetUrl = (path: string) => `${import.meta.env.BASE_URL}${path}`;
