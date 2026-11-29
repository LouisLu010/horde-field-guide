import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { enrichSources, worldToPercent, type Supplement } from '../scripts/supplement.ts';
import type { Atlas, SourceData } from '../scripts/sync-quests.ts';

const source: SourceData = {
  _meta: { build: 'new', built_at: '', total: 5 },
  reward_items: { 40: { name: '密信' } },
  quests: [
    { id: 1, name: '未标阵营', listed: true, placeholder: false },
    {
      id: 2,
      name: '部落任务',
      side: '部落',
      listed: true,
      placeholder: false,
      goals: [{ id: 10, name: '中文目标', type: 'creature' }],
    },
    {
      id: 3,
      name: '双方任务',
      listed: true,
      placeholder: false,
      start_items: [{ id: 40, name: '密信' }],
    },
    { id: 4, name: '隐藏', listed: false, placeholder: false },
    { id: 5, name: '占位', listed: true, placeholder: true },
  ],
};
const frame = { ui_map: 1446, map: 1, left: -218.75, right: -7118.75, top: -5875, bottom: -10475 };
const atlas: Atlas = {
  _meta: { build: 'new' },
  maps: [{ id: 1446, name: '塔纳利斯', type: 'zone', area_id: 440, art: 'maps/1446.webp' }],
  quest_maps: {},
};
const supplement: Supplement = {
  quest: [
    { id: 1, side: 1 },
    { id: 2, side: 1 },
    { id: 3, side: 2 },
  ],
  quest_start: [
    { quest: 2, id: 10, kind: 'npc' },
    { quest: 3, id: 40, kind: 'item' },
  ],
  quest_end: [
    { quest: 2, id: 11, kind: 'npc' },
    { quest: 3, id: 20, kind: 'object' },
  ],
  npc: [
    { id: 10, name: 'English NPC' },
    { id: 11, name: 'Second NPC' },
  ],
  object: [{ id: 20, name: 'A Chest' }],
  spawn: [
    { id: 10, kind: 'npc', map: 1, x: -7193.5, y: -3793.5 },
    { id: 10, kind: 'npc', map: 1, x: -7200, y: -3790 },
    { id: 11, kind: 'npc', map: 30, x: -7193.5, y: -3793.5 },
    { id: 20, kind: 'object', map: 1, x: -7193.5, y: -3793.5 },
  ],
  ui_map: [frame],
  mechanic: [
    { quest: 2, kind: 'escort' },
    { quest: 2, kind: 'escort' },
    { quest: 3, kind: 'other' },
  ],
};

describe('older-source supplement boundaries', () => {
  it('only fills missing faction, actors and locations without mutating inputs', () => {
    const result = enrichSources(source, {}, atlas, supplement);
    assert.equal(result.data.quests[0].tmp?.side, '联盟');
    assert.equal(result.data.quests[1].side, '部落');
    assert.equal(result.temporary[2].start?.[0].name, '中文目标');
    assert.equal(result.temporary[2].end?.[0].name, 'Second NPC');
    assert.equal(result.temporary[3].start, undefined);
    assert.equal(result.data.quests[2].start_items?.[0].name, '密信');
    assert.deepEqual(result.data.quests[1].mechanics, ['escort']);
    assert.equal(result.atlas.quest_maps[2][0].marks.length, 1);
    assert.equal(result.atlas.quest_maps[2][0].marks[0].src, 'polestar-data');
    assert.equal(result.atlas.quest_maps[3][0].marks[0].name, 'A Chest');
    assert.equal(source.quests[0].tmp, undefined);
    assert.deepEqual(atlas.quest_maps, {});
  });
  it('preserves existing actors, coordinates and localized names', () => {
    const located: Atlas = {
      ...atlas,
      quest_maps: {
        2: [
          {
            map: 1446,
            marks: [
              {
                k: 'start',
                who_id: 10,
                who: 'npc',
                name: '更新的中文名',
                x: 0.1,
                y: 0.2,
                src: 'ingame',
                by: [{ id: 10, who: 'npc', name: '更新的中文名' }],
              },
            ],
          },
        ],
      },
    };
    const result = enrichSources(
      source,
      {
        2: {
          start: [{ id: 10, name: '官方接取人', kind: 'npc' }],
          end: [{ id: 12, name: '官方交付人', kind: 'npc' }],
        },
      },
      located,
      supplement,
    );
    assert.equal(result.temporary[2].start?.[0].name, '官方接取人');
    assert.equal(result.temporary[2].end?.[0].id, 12);
    assert.equal(result.atlas.quest_maps[2][0].marks[0].x, 0.1);
    assert.ok(!result.data.quests[1].supplementFields?.includes('接取人'));
  });
  it('keeps unavailable names explicit and never projects instance points onto a continent', () => {
    const result = enrichSources(source, {}, atlas, {
      ...supplement,
      quest_end: [{ quest: 2, id: 99, kind: 'npc' }],
      spawn: [{ id: 99, kind: 'npc', map: 30, x: -7193.5, y: -3793.5 }],
      mechanic: [],
    });
    assert.equal(result.temporary[2].end?.[0].name, 'NPC #99');
    assert.equal(result.atlas.quest_maps[2], undefined);
    assert.equal(result.data.quests[2].mechanics, undefined);
  });
  it('does not replace explicit temporary faction and ignores maps with no art', () => {
    const input = {
      ...source,
      quests: source.quests.map((quest) =>
        quest.id === 1 ? { ...quest, tmp: { side: '部落' } } : quest,
      ),
    };
    const result = enrichSources(
      input,
      { 1: { start: [{ name: '未编号 NPC', kind: 'npc' }] } },
      { ...atlas, maps: atlas.maps.map((map) => ({ ...map, art: undefined })) },
      supplement,
    );
    assert.equal(result.data.quests[0].tmp?.side, '部落');
    assert.deepEqual(result.atlas.quest_maps, {});
  });
});

describe('world coordinates to map percentages', () => {
  it('matches an independently supplied reference point without swapping axes', () => {
    const result = worldToPercent(
      { id: 7564, kind: 'npc', map: 1, x: -7193.5, y: -3793.5 },
      frame,
    )!;
    assert.equal(Math.round(result.x * 1000) / 10, 51.8);
    assert.equal(Math.round(result.y * 1000) / 10, 28.7);
  });
  it('rejects other maps, degenerate frames, out-of-bounds points and NaN', () => {
    const point = { id: 1, kind: 'npc', map: 1, x: -7193.5, y: -3793.5 };
    assert.equal(worldToPercent({ ...point, map: 0 }, frame), null);
    assert.equal(worldToPercent(point, { ...frame, right: frame.left }), null);
    assert.equal(worldToPercent(point, { ...frame, top: frame.bottom }), null);
    assert.equal(worldToPercent({ ...point, x: 1000 }, frame), null);
    assert.equal(worldToPercent({ ...point, y: NaN }, frame), null);
  });
});
