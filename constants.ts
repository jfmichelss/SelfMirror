
import { Emotion, Theme, Language } from './types';

export const VALUES_OPTIONS: Record<Language, string[]> = {
  en: ['Autonomy', 'Balance', 'Creativity', 'Empathy', 'Freedom', 'Growth', 'Honesty', 'Impact', 'Justice', 'Knowledge', 'Legacy', 'Loyalty', 'Optimism', 'Peace', 'Resilience', 'Security', 'Truth', 'Wisdom'],
  pt: ['Autonomia', 'Equilíbrio', 'Criatividade', 'Empatia', 'Liberdade', 'Crescimento', 'Honestidade', 'Impacto', 'Justiça', 'Conhecimento', 'Legado', 'Lealdade', 'Otimismo', 'Paz', 'Resiliência', 'Segurança', 'Verdade', 'Sabedoria']
};

export const EMOTION_MAP: Record<Emotion, string> = {
  [Emotion.HAPPY]: '😊',
  [Emotion.ANXIOUS]: '😟',
  [Emotion.CALM]: '🧘',
  [Emotion.SAD]: '😢',
  [Emotion.EXCITED]: '🤩',
  [Emotion.STRESSED]: '😫',
  [Emotion.NEUTRAL]: '😐'
};

export const THEME_ICONS: Record<Theme, string> = {
  [Theme.WORK]: '💼',
  [Theme.RELATIONSHIPS]: '❤️',
  [Theme.FINANCE]: '💰',
  [Theme.HEALTH]: '💪',
  [Theme.SPIRITUAL]: '✨',
  [Theme.PERSONAL_GROWTH]: '🌱'
};

export const AVATAR_OPTIONS = ['👤', '👽', '🤖', '🦊', '🐱', '🐶', '🦁', '🌟', '💎', '🔥'];

export const MOMENT_COLORS = [
  { name: 'Default', value: 'bg-zinc-900/50' },
  { name: 'Rose', value: 'bg-rose-900/20 border-rose-500/30' },
  { name: 'Indigo', value: 'bg-indigo-900/20 border-indigo-500/30' },
  { name: 'Emerald', value: 'bg-emerald-900/20 border-emerald-500/30' },
  { name: 'Amber', value: 'bg-amber-900/20 border-amber-500/30' },
];
