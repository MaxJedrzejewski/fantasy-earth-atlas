export type ISO3 = string;
export interface LoreFile { schemaVersion: 2; count: number; entries: Record<ISO3, LoreEntry> }
export interface LoreEntry { title: string; description: string }
