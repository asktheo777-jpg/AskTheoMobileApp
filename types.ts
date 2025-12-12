
export interface Verse {
  number: number;
  text: string;
}

export interface Chapter {
  book: string;
  chapterNumber: number;
  verses: Verse[];
}

export enum AppMode {
  READING = 'READING',
  CHAT = 'CHAT'
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  image?: string; // Base64 data URL
  isLoading?: boolean;
  skipAnimation?: boolean;
}

export interface ChatSession {
  id: string;
  title: string;
  date: string;
}

export type Tier = 'seed' | 'roots' | 'harvest';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatar: string;
  tier: Tier;
  credits_used: number;
  credits_limit: number;
  denomination?: string; // New field for theology steering
}
