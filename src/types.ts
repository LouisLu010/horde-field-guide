export type ZoneId = string;

export interface Zone {
  id: ZoneId;
  name: string;
  shortName: string;
  mapId?: number;
  color: string;
}

export interface Location {
  name: string;
  area: string;
  zoneId?: ZoneId;
  x?: number;
  y?: number;
  kind: 'start' | 'target' | 'end';
  source?: string;
  goalIndex?: number;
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
  level: number | null;
  minLevel: number | null;
  type: string;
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
  contentKind?: 'curated' | 'reference' | 'incomplete';
  isNew?: boolean;
  scope?: boolean;
  category?: string;
  availabilityNote?: string;
  relations?: { label: string; ids: number[] }[];
  restrictions?: string[];
  faction?: string;
  dataSources?: string[];
  supplementFields?: string[];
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
  scope?: 'leveling' | 'all';
  content?: 'all' | 'curated' | 'reference' | 'incomplete' | 'new';
  category?: string;
  page?: number;
}

export interface CatalogGoal {
  id?: number;
  name: string;
  count: number;
  type: string;
  description?: string;
  objectiveId?: number;
}

export interface CatalogRecord {
  id: number;
  name: string;
  zoneId: ZoneId;
  zoneName: string;
  level: number | null;
  minLevel: number | null;
  objective: string;
  goals: CatalogGoal[];
  locations: Location[];
  starts: { name: string; kind: string }[];
  ends: { name: string; kind: string }[];
  supplied: string[];
  relations: { label: string; ids: number[] }[];
  restrictions: string[];
  category: string;
  isNew: boolean;
  scope: boolean;
  faction: string;
  availabilityNote?: string;
  sources: string[];
  mechanics?: string[];
  supplementFields?: string[];
}
