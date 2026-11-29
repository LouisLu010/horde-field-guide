import type { Journal, Quest, QuestFilters } from '../types.ts';
import { quests, questById, zoneById } from '../data/quests.ts';

export const JOURNAL_KEY = 'horde-field-guide:v1';

export function emptyJournal(): Journal {
  return { version: 1, bookmarks: [], steps: {}, notes: {}, lastQuestId: null, largeText: false };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseJournal(raw: string | null): Journal {
  if (!raw) return emptyJournal();
  try {
    const input: unknown = JSON.parse(raw);
    if (!isRecord(input) || input.version !== 1) return emptyJournal();
    const result = emptyJournal();
    result.largeText = input.largeText === true;
    for (const quest of quests) {
      if (Array.isArray(input.bookmarks) && input.bookmarks.includes(quest.id))
        result.bookmarks.push(quest.id);
      if (input.lastQuestId === quest.id) result.lastQuestId = quest.id;
      if (isRecord(input.steps) && Array.isArray(input.steps[quest.id])) {
        result.steps[quest.id] = [
          ...new Set(
            (input.steps[quest.id] as unknown[]).filter(
              (value): value is number =>
                typeof value === 'number' &&
                Number.isInteger(value) &&
                value >= 0 &&
                value < quest.steps.length,
            ),
          ),
        ];
      }
      if (isRecord(input.notes) && typeof input.notes[quest.id] === 'string') {
        result.notes[quest.id] = (input.notes[quest.id] as string).slice(0, 1000);
      }
    }
    return result;
  } catch {
    return emptyJournal();
  }
}

export function readJournal(storage: Pick<Storage, 'getItem'>): {
  journal: Journal;
  available: boolean;
} {
  try {
    return { journal: parseJournal(storage.getItem(JOURNAL_KEY)), available: true };
  } catch {
    return { journal: emptyJournal(), available: false };
  }
}

export function writeJournal(storage: Pick<Storage, 'setItem'>, journal: Journal): boolean {
  try {
    storage.setItem(JOURNAL_KEY, JSON.stringify(journal));
    return true;
  } catch {
    return false;
  }
}

export function questProgress(quest: Quest, journal: Journal) {
  const valid = new Set(
    (journal.steps[quest.id] ?? []).filter(
      (index) => Number.isInteger(index) && index >= 0 && index < quest.steps.length,
    ),
  );
  return {
    completed: valid.size,
    total: quest.steps.length,
    done: valid.size === quest.steps.length,
  };
}

export function toggleStep(journal: Journal, quest: Quest, index: number): Journal {
  if (!Number.isInteger(index) || index < 0 || index >= quest.steps.length) return journal;
  const steps = journal.steps[quest.id] ?? [];
  return {
    ...journal,
    lastQuestId: quest.id,
    steps: {
      ...journal.steps,
      [quest.id]: steps.includes(index)
        ? steps.filter((value) => value !== index)
        : [...steps, index],
    },
  };
}

export function toggleBookmark(journal: Journal, questId: number): Journal {
  if (!questById.has(questId)) return journal;
  return {
    ...journal,
    bookmarks: journal.bookmarks.includes(questId)
      ? journal.bookmarks.filter((id) => id !== questId)
      : [...journal.bookmarks, questId],
  };
}

function normalize(text: string) {
  return text.toLocaleLowerCase().replace(/[\s\p{P}]/gu, '');
}

const searchIndex = new WeakMap<Quest, string>();

export function paginateQuests<T>(items: T[], requestedPage = 1, pageSize = 30) {
  const size = Number.isFinite(pageSize) ? Math.max(1, Math.floor(pageSize)) : 30;
  const pages = Math.max(1, Math.ceil(items.length / size));
  const page = Number.isFinite(requestedPage)
    ? Math.min(pages, Math.max(1, Math.floor(requestedPage)))
    : 1;
  return { items: items.slice((page - 1) * size, page * size), page, pages };
}

export function filterQuests(items: Quest[], filters: QuestFilters, journal: Journal): Quest[] {
  const terms = filters.query.trim().split(/\s+/).map(normalize).filter(Boolean);
  const exactId = /^#?\d+$/.test(filters.query.trim())
    ? Number(filters.query.trim().replace('#', ''))
    : null;
  return items.filter((quest) => {
    if (filters.scope === 'leveling' && filters.view !== 'journal' && !quest.scope) return false;
    if (filters.content === 'new' && !quest.isNew) return false;
    if (
      filters.content &&
      filters.content !== 'all' &&
      filters.content !== 'new' &&
      quest.contentKind !== filters.content
    )
      return false;
    if (filters.category && filters.category !== 'all' && quest.category !== filters.category)
      return false;
    if (exactId !== null && quest.id !== exactId) return false;
    if (filters.zoneId !== 'all' && quest.zoneId !== filters.zoneId) return false;
    if (
      filters.playerLevel !== null &&
      (quest.minLevel === null || quest.minLevel <= 0 || quest.minLevel > filters.playerLevel)
    )
      return false;
    const progress = questProgress(quest, journal);
    if (
      filters.view === 'journal' &&
      !journal.bookmarks.includes(quest.id) &&
      progress.completed === 0 &&
      !journal.notes[quest.id]
    )
      return false;
    if (filters.status === 'active' && (progress.done || progress.completed === 0)) return false;
    if (filters.status === 'done' && !progress.done) return false;
    if (!terms.length || exactId !== null) return true;
    let haystack = searchIndex.get(quest);
    if (haystack === undefined) {
      const zone = zoneById.get(quest.zoneId);
      haystack = normalize(
        [
          quest.name,
          quest.summary,
          quest.objective,
          zone?.name,
          quest.id,
          ...quest.keywords,
          ...quest.locations.map((location) => `${location.name}${location.area}`),
        ].join(' '),
      );
      searchIndex.set(quest, haystack);
    }
    return terms.every((term) => haystack.includes(term));
  });
}

export function getQuestFromHash(hash: string): Quest | undefined {
  const match = /^#quest\/(\d+)$/.exec(hash);
  return match ? questById.get(Number(match[1])) : undefined;
}
