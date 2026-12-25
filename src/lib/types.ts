export type Lang = "ru" | "en";

export interface AltGroup { pos: string; words: string[] }

export interface Result {
  text: string;
  translation: string;
  from: Lang;
  to: Lang;
  isWord: boolean;
  alts: AltGroup[];
}

export interface HistoryItem { id: string; text: string; translation: string; from: Lang; to: Lang; ts: number }
export interface Favorite { id: string; en: string; ru: string }

export interface Theme {
  colors: string[];
  speed: number;
  font: string;
  ink: string;
}
