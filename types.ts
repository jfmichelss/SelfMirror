
export type Language = 'en' | 'pt';
export type HonestyLevel = 'gentle' | 'direct' | 'brutal';
export type AuthMethod = 'account' | 'guest';
export type ThemePreference = 'system' | 'light' | 'dark';

export enum Emotion {
  HAPPY = 'Happy',
  ANXIOUS = 'Anxious',
  CALM = 'Calm',
  SAD = 'Sad',
  EXCITED = 'Excited',
  STRESSED = 'Stressed',
  NEUTRAL = 'Neutral'
}

export enum Theme {
  WORK = 'Work',
  RELATIONSHIPS = 'Relationships',
  FINANCE = 'Finance',
  HEALTH = 'Health',
  SPIRITUAL = 'Spiritual',
  PERSONAL_GROWTH = 'Personal Growth'
}

export interface Moment {
  id: string;
  timestamp: number;
  content: string;
  type: 'text' | 'audio';
  emotion: Emotion;
  theme: Theme;
  psychologicalTrait: string;
  imageUrl?: string;
  color?: string;
}

export interface UserProfile {
  name: string;
  age: string;
  goals: string;
  values: string[];
  honestyLevel: HonestyLevel;
  profilePhotoUrl?: string;
  avatar?: string;
}

export interface FutureInteraction {
  id: string;
  timestamp: number;
  question: string;
  answer: string;
  dominantEmotion: Emotion;
}

export interface AppState {
  isAuthenticated: boolean;
  userEmail: string | null;
  profile: UserProfile | null;
  moments: Moment[];
  interactions: FutureInteraction[];
  language: Language;
  hasCompletedOnboarding: boolean;
}
