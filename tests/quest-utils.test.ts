import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { catalogMetadata, guideCounts, quests, zones } from '../src/data/quests.ts';
import {
  emptyJournal,
  filterQuests,
  getQuestFromHash,
  JOURNAL_KEY,
  parseJournal,
  paginateQuests,
  questProgress,
  readJournal,
  toggleBookmark,
  toggleStep,
  writeJournal,
} from '../src/lib/quest-utils.ts';
import type { QuestFilters } from '../src/types.ts';

const filters: QuestFilters = {
  query: '',
  zoneId: 'all',
  playerLevel: null,
  view: 'all',
  status: 'all',
};
const first = quests[0];

describe('quest search and filters', () => {
  it('lists the actual curated collection', () => {
    assert.equal(
      filterQuests(quests, filters, emptyJournal()).length,
      catalogMetadata.counts.imported,
    );
    assert.equal(
      quests.filter((quest) => quest.contentKind === 'curated').length,
      guideCounts.curated,
    );
  });
  it('searches by quest, item, NPC, map and ID', () => {
    for (const query of ['口渴的地精', '露水腺', '2605', '#2605']) {
      assert.deepEqual(
        filterQuests(quests, { ...filters, query }, emptyJournal()).map((q) => q.id),
        [2605],
      );
    }
    assert.ok(
      filterQuests(quests, { ...filters, query: '马林' }, emptyJournal()).some(
        (quest) => quest.id === 2605,
      ),
    );
    assert.ok(filterQuests(quests, { ...filters, query: '冬泉谷' }, emptyJournal()).length > 2);
  });
  it('matches punctuation and case while requiring every search term', () => {
    assert.equal(
      filterQuests(quests, { ...filters, query: ' a-me 01 ' }, emptyJournal())[0]?.id,
      4243,
    );
    assert.equal(
      filterQuests(quests, { ...filters, query: '露水腺  加基森' }, emptyJournal())[0]?.id,
      2605,
    );
    assert.equal(
      filterQuests(quests, { ...filters, query: '露水腺 冬泉' }, emptyJournal()).length,
      0,
    );
  });
  it('combines minimum level and map filtering', () => {
    const selected = filterQuests(
      quests,
      { ...filters, zoneId: 'tanaris', playerLevel: 40 },
      emptyJournal(),
    );
    assert.ok(selected.length > 3);
    assert.ok(
      selected.every(
        (quest) => quest.zoneId === 'tanaris' && quest.minLevel !== null && quest.minLevel <= 40,
      ),
    );
    assert.equal(
      filterQuests(quests, { ...filters, zoneId: 'winterspring', playerLevel: 40 }, emptyJournal())
        .length,
      0,
    );
    assert.ok(
      filterQuests(quests, { ...filters, playerLevel: 60 }, emptyJournal()).every(
        (quest) => quest.minLevel !== null && quest.minLevel > 0 && quest.minLevel <= 60,
      ),
    );
  });
  it('shows only saved, started or annotated quests in journal', () => {
    const journal = emptyJournal();
    journal.bookmarks = [2605];
    journal.steps[1690] = [0];
    journal.notes[992] = '明天采水';
    const selected = filterQuests(quests, { ...filters, view: 'journal' }, journal);
    assert.deepEqual(
      selected.map((q) => q.id),
      [2605, 1690, 992],
    );
    assert.equal(filterQuests(quests, { ...filters, view: 'journal' }, emptyJournal()).length, 0);
  });
  it('separates active and completed progress', () => {
    const journal = emptyJournal();
    journal.steps[2605] = [0, 1, 2, 3];
    journal.steps[1690] = [0];
    assert.deepEqual(
      filterQuests(quests, { ...filters, status: 'active' }, journal).map((q) => q.id),
      [1690],
    );
    assert.deepEqual(
      filterQuests(quests, { ...filters, status: 'done' }, journal).map((q) => q.id),
      [2605],
    );
  });
  it('returns an empty list for unavailable content', () => {
    assert.deepEqual(
      filterQuests(quests, { ...filters, query: '完全不存在的任务' }, emptyJournal()),
      [],
    );
  });
});

describe('journal validation and persistence', () => {
  it('recovers malformed, unsupported, missing and non-object values', () => {
    for (const raw of [null, '', '{broken', 'null', '[]', '5', '{"version":2}'])
      assert.deepEqual(parseJournal(raw), emptyJournal());
  });
  it('removes unknown quest IDs, invalid indices and duplicate steps', () => {
    const journal = parseJournal(
      JSON.stringify({
        version: 1,
        bookmarks: [2605, 2605, 999999],
        steps: { 2605: [0, 0, 3, -1, 4, '1', 0.5], 1690: 'bad', 999999: [0] },
        notes: { 2605: 'a'.repeat(1100), 1690: 15, 999999: 'unknown' },
        lastQuestId: 2605,
        largeText: true,
      }),
    );
    assert.deepEqual(journal.bookmarks, [2605]);
    assert.deepEqual(journal.steps, { 2605: [0, 3] });
    assert.equal(journal.notes[2605].length, 1000);
    assert.equal(journal.notes[1690], undefined);
    assert.equal(journal.lastQuestId, 2605);
    assert.equal(journal.largeText, true);
  });
  it('ignores invalid field shapes', () => {
    assert.deepEqual(
      parseJournal(
        '{"version":1,"bookmarks":{},"steps":[],"notes":[],"lastQuestId":999999,"largeText":"yes"}',
      ),
      emptyJournal(),
    );
  });
  it('roundtrips a valid journal through storage', () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => {
        values.set(key, value);
      },
    };
    const journal = toggleStep(toggleBookmark(emptyJournal(), 2605), first, 0);
    assert.equal(writeJournal(storage, journal), true);
    assert.ok(values.get(JOURNAL_KEY));
    assert.deepEqual(readJournal(storage), { journal, available: true });
  });
  it('degrades gracefully when storage is disabled or full', () => {
    const storage = {
      getItem: () => {
        throw new Error('Access denied');
      },
      setItem: () => {
        throw new Error('Quota exceeded');
      },
    };
    assert.equal(writeJournal(storage, emptyJournal()), false);
    assert.deepEqual(readJournal(storage), { journal: emptyJournal(), available: false });
  });
  it('produces independent default objects', () => {
    const journal = emptyJournal();
    journal.bookmarks.push(2605);
    assert.deepEqual(emptyJournal().bookmarks, []);
  });
});

describe('progress and bookmarks', () => {
  it('toggles steps without mutating previous state', () => {
    const previous = emptyJournal();
    const updated = toggleStep(previous, first, 0);
    assert.deepEqual(previous.steps, {});
    assert.deepEqual(updated.steps[2605], [0]);
    assert.equal(updated.lastQuestId, 2605);
    assert.deepEqual(toggleStep(updated, first, 0).steps[2605], []);
  });
  it('rejects invalid steps and handles duplicates in progress calculation', () => {
    const journal = emptyJournal();
    for (const invalid of [-1, 4, 1.5, Number.NaN])
      assert.equal(toggleStep(journal, first, invalid), journal);
    journal.steps[2605] = [0, 0, 1, 2, 3, 99];
    assert.deepEqual(questProgress(first, journal), { completed: 4, total: 4, done: true });
    assert.deepEqual(questProgress(first, emptyJournal()), { completed: 0, total: 4, done: false });
  });
  it('toggles bookmarks and rejects unknown quests', () => {
    const journal = emptyJournal();
    assert.equal(toggleBookmark(journal, -1), journal);
    const saved = toggleBookmark(journal, 2605);
    assert.deepEqual(saved.bookmarks, [2605]);
    assert.deepEqual(journal.bookmarks, []);
    assert.deepEqual(toggleBookmark(saved, 2605).bookmarks, []);
  });
});

describe('routes and data integrity', () => {
  it('resolves a valid deep link and rejects unknown or malformed routes', () => {
    assert.equal(getQuestFromHash('#quest/2605')?.id, 2605);
    for (const hash of ['', '#journal', '#quest/-1', '#quest/999999', '#quest/2605evil'])
      assert.equal(getQuestFromHash(hash), undefined);
  });
  it('has valid IDs, destinations, sources and local step references', () => {
    assert.equal(new Set(quests.map((q) => q.id)).size, quests.length);
    for (const quest of quests) {
      assert.ok(zones.some((zone) => zone.id === quest.zoneId));
      assert.ok(quest.level === null || Number.isFinite(quest.level));
      assert.ok(quest.minLevel === null || Number.isFinite(quest.minLevel));
      assert.ok(quest.steps.length >= 3);
      assert.equal(quest.sourceUrl, `https://wuxianwow.com/quest/${quest.id}`);
      for (const step of quest.steps) {
        if (step.locationIndex !== undefined) assert.ok(quest.locations[step.locationIndex]);
      }
      for (const location of quest.locations) {
        if (location.x !== undefined)
          assert.ok(
            location.x >= 0 &&
              location.x <= 100 &&
              location.y !== undefined &&
              location.y >= 0 &&
              location.y <= 100,
          );
      }
      if (quest.nextQuest?.id) assert.ok(quests.some((next) => next.id === quest.nextQuest!.id));
    }
  });
});

describe('expanded catalog filters and pagination', () => {
  it('keeps all imported quests accessible and includes related 40–60 level tasks', () => {
    const leveling = filterQuests(quests, { ...filters, scope: 'leveling' }, emptyJournal());
    assert.equal(leveling.length, catalogMetadata.counts.leveling);
    assert.ok(leveling.some((quest) => quest.id === 84213));
    assert.equal(
      filterQuests(quests, { ...filters, scope: 'all' }, emptyJournal()).length,
      quests.length,
    );
  });
  it('searches exact quest IDs and separates similarly named stages', () => {
    assert.deepEqual(
      filterQuests(quests, { ...filters, query: '4245' }, emptyJournal()).map((quest) => quest.id),
      [4245],
    );
    for (const id of [1690, 1691, 4243, 4244, 4245])
      assert.equal(getQuestFromHash(`#quest/${id}`)?.id, id);
  });
  it('filters imported sources, new content and categories', () => {
    for (const content of ['curated', 'reference', 'incomplete'] as const) {
      const rows = filterQuests(quests, { ...filters, content }, emptyJournal());
      assert.equal(rows.length, guideCounts[content]);
      assert.ok(rows.every((quest) => quest.contentKind === content));
    }
    const newRows = filterQuests(quests, { ...filters, content: 'new' }, emptyJournal());
    assert.equal(newRows.length, catalogMetadata.counts.newQuests);
    assert.ok(newRows.every((quest) => quest.isNew));
    const dungeon = filterQuests(quests, { ...filters, category: '地下城' }, emptyJournal());
    assert.ok(dungeon.length > 0);
    assert.ok(dungeon.every((quest) => quest.category === '地下城'));
  });
  it('does not hide low-level saved prerequisites from the journal', () => {
    const prerequisite = quests.find((quest) => !quest.scope)!;
    const journal = toggleBookmark(emptyJournal(), prerequisite.id);
    assert.equal(
      filterQuests(quests, { ...filters, scope: 'leveling', view: 'journal' }, journal)[0]?.id,
      prerequisite.id,
    );
  });
  it('clamps pages and handles empty results and invalid sizes', () => {
    const items = Array.from({ length: 65 }, (_, index) => index);
    assert.deepEqual(paginateQuests(items, 2).items, items.slice(30, 60));
    assert.deepEqual(paginateQuests(items, 99), { items: items.slice(60), page: 3, pages: 3 });
    assert.equal(paginateQuests(items, -1).page, 1);
    assert.equal(paginateQuests(items, NaN, Infinity).items.length, 30);
    assert.equal(paginateQuests(items, 1, 0).items.length, 1);
    assert.deepEqual(paginateQuests([]), { items: [], page: 1, pages: 1 });
  });
});
