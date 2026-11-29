export type ZoneId = 'tanaris' | 'ungoro' | 'felwood' | 'winterspring';

export interface Zone {
  id: ZoneId;
  name: string;
  shortName: string;
  mapId: number;
  color: string;
}

export interface Location {
  name: string;
  area: string;
  zoneId?: ZoneId;
  x?: number;
  y?: number;
  kind: 'start' | 'target' | 'end';
}

export interface QuestStep {
  title: string;
  body: string;
  locationIndex?: number;
}

export interface Quest {
  id: number;
  name: string;
  zoneId: ZoneId;
  level: number;
  minLevel: number;
  type: '收集' | '击杀' | '护送' | '找人' | '使用物品' | '探索';
  summary: string;
  objective: string;
  keywords: string[];
  prerequisites: string;
  supplies: string;
  locations: Location[];
  steps: QuestStep[];
  tips: { title: string; body: string }[];
  nextQuest?: { name: string; id?: number };
  sourceUrl: string;
  reviewedAt: string;
}

export interface Journal {
  version: 1;
  bookmarks: number[];
  steps: Record<string, number[]>;
  notes: Record<string, string>;
  lastQuestId: number | null;
  largeText: boolean;
}

export interface QuestFilters {
  query: string;
  zoneId: ZoneId | 'all';
  playerLevel: number | null;
  view: 'all' | 'journal';
  status: 'all' | 'active' | 'done';
}
