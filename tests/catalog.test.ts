import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { buildCatalog, cleanText, inLevelingScope } from '../scripts/sync-quests.ts';
import { buildQuest, goalAction } from '../src/lib/catalog.ts';
import { catalogMetadata, quests, questById, zones } from '../src/data/quests.ts';
import snapshot from '../src/data/catalog.json' with { type: 'json' };
import type { CatalogRecord } from '../src/types.ts';

const fixture: CatalogRecord = {
  id: 100,
  name: '测试任务',
  zoneId: 'tanaris',
  zoneName: '塔纳利斯',
  level: 45,
  minLevel: 40,
  objective: '收集材料后交给收货人。',
  goals: [{ id: 1, name: '材料', count: 3, type: 'item', objectiveId: 1 }],
  locations: [
    { name: '接取人', area: '加基森', kind: 'start', zoneId: 'tanaris', x: 50, y: 30 },
    {
      name: '目标生物',
      area: '沙漠',
      kind: 'target',
      goalIndex: 0,
      zoneId: 'tanaris',
      x: 60,
      y: 40,
    },
    { name: '收货人', area: '棘齿城', kind: 'end', zoneId: 'map-1413', x: 63, y: 39 },
  ],
  starts: [{ name: '接取人', kind: 'npc' }],
  ends: [{ name: '收货人', kind: 'npc' }],
  supplied: ['任务道具'],
  relations: [{ label: '前置：全部完成', ids: [99] }],
  restrictions: ['职业：猎人'],
  category: '职业',
  isNew: true,
  scope: true,
  faction: '部落',
  sources: ['server', 'questie'],
};

describe('catalog guide conversion', () => {
  it('uses goal-specific locations and the actual cross-zone hand-in', () => {
    const quest = buildQuest(fixture, '2026-11-29');
    assert.equal(quest.contentKind, 'reference');
    assert.equal(quest.steps[1].title, '收集材料 × 3');
    assert.equal(quest.steps[1].locationIndex, 1);
    assert.match(quest.steps[1].body, /沙漠/);
    assert.match(quest.steps[1].body, /制作、购买/);
    assert.equal(quest.steps.at(-1)?.locationIndex, 2);
    assert.match(quest.steps.at(-1)!.body, /收货人/);
    assert.deepEqual(quest.relations, fixture.relations);
    assert.equal(quest.supplies, '任务道具');
  });
  it('never invents coordinates, actors or a return-to-giver instruction', () => {
    const quest = buildQuest(
      {
        ...fixture,
        objective: '',
        goals: [],
        locations: [],
        starts: [],
        ends: [],
        supplied: [],
        minLevel: null,
        relations: [],
      },
      '2026-11-29',
    );
    assert.equal(quest.contentKind, 'incomplete');
    assert.equal(quest.locations[0].x, undefined);
    assert.match(quest.steps.at(-1)!.body, /不要假定/);
    assert.match(quest.prerequisites, /尚未确认/);
    assert.match(quest.objective, /暂未提供/);
  });
  it('supports item starts, goal-only records, unknown targets and descriptive objectives', () => {
    const quest = buildQuest(
      {
        ...fixture,
        objective: '',
        starts: [{ name: '密信', kind: 'item' }],
        locations: [],
        goals: [{ name: '卫兵', count: 1, type: 'talk' }],
        supplied: [],
        relations: [],
      },
      '2026-11-29',
    );
    assert.match(quest.steps[0].body, /背包/);
    assert.equal(quest.objective, '交谈：卫兵');
    assert.equal(quest.steps[1].locationIndex, undefined);
    assert.match(quest.steps[1].body, /暂无匹配/);
    assert.equal(goalAction({ name: '野兽', count: 2, type: 'creature' }), '击败野兽 × 2');
    assert.equal(
      goalAction({ name: '对话目标', description: '说服卫兵', count: 1, type: 'creature' }),
      '说服卫兵',
    );
    assert.equal(
      goalAction({ name: '事件', description: '点亮火盆', count: 2, type: 'object' }),
      '点亮火盆 × 2',
    );
    assert.equal(goalAction({ name: '山顶', count: 1, type: 'area' }), '完成：山顶');
  });
  it('keeps dialogue placeholders incomplete and handles escort/use-item text', () => {
    const quest = buildQuest(
      {
        ...fixture,
        objective: '<某人发出咆哮。>',
        goals: [],
        ends: [{ name: '物件 #123', kind: 'object' }],
      },
      '2026-11-29',
    );
    assert.equal(quest.contentKind, 'incomplete');
    const escort = buildQuest({ ...fixture, objective: '护送旅人回家。', goals: [] }, '2026-11-29');
    assert.equal(escort.type, '护送');
    assert.match(escort.steps[1].body, /护送/);
    const item = buildQuest(
      { ...fixture, objective: '使用信号枪。', goals: [], starts: [], ends: [] },
      '2026-11-29',
    );
    assert.equal(item.type, '使用物品');
    assert.match(item.steps[0].body, /接取人/);
    const kill = buildQuest(
      { ...fixture, goals: [{ name: '野兽', count: 2, type: 'creature' }] },
      '2026-11-29',
    );
    assert.equal(kill.type, '击杀');
    const mechanics = buildQuest(
      { ...fixture, mechanics: ['escort', 'timed', 'unknown'] },
      '2026-11-29',
    );
    assert.equal(mechanics.type, '护送');
    assert.ok(mechanics.tips.some((tip) => tip.title === '这是护送流程'));
    assert.ok(mechanics.tips.some((tip) => tip.title === '这条任务有时间限制'));
  });
});

describe('source importer contract', () => {
  const atlas = {
    _meta: { build: 'fixture' },
    maps: [{ id: 1446, name: '塔纳利斯', area_id: 440, type: 'zone', art: 'maps/1446.webp' }],
    quest_maps: {},
  };
  const base = {
    id: 1,
    name: '任务一',
    listed: true,
    placeholder: false,
    level: 42,
    min_level: 38,
    zone: { id: 440, name: '塔纳利斯' },
    source: 'cache',
  };
  it('filters alliance and hidden rows, with source faction taking priority', () => {
    const data = {
      _meta: { build: 'fixture', built_at: '', total: 6 },
      reward_items: {},
      quests: [
        base,
        { ...base, id: 2, side: '联盟' },
        { ...base, id: 3, listed: false },
        { ...base, id: 4, placeholder: true },
        { ...base, id: 5, side: '部落', tmp: { side: '联盟' } },
        { ...base, id: 6, tmp: { side: '联盟' } },
      ],
    };
    const result = buildCatalog(data, {}, atlas);
    assert.deepEqual(
      result.quests.map((quest) => quest.id),
      [1, 5],
    );
    assert.equal(result.counts.excludedAlliance, 2);
    assert.equal(result.counts.leveling, 2);
  });
  it('preserves prerequisite semantics, restrictions and repeatable/self-loop data safely', () => {
    const result = buildCatalog(
      {
        _meta: {
          build: 'fixture',
          built_at: '',
          total: 2,
          thirdparty_pscorr: { remove: [{ id: 1 }] },
        },
        reward_items: { 55: { name: '信号枪' } },
        quests: [
          { ...base, provided: 55, next: 1, prev: [1], time_limit: 90 },
          { ...base, id: 2, prev: [1], next: 3 },
        ],
      },
      {
        1: {
          pre: { all: [4, 5], any: [6, 7] },
          parent: 8,
          excl: [9],
          classes: ['猎人'],
          races: ['兽人'],
          skill: { name: '工程学', value: 200 },
          rep_min: { name: '加基森', standing: '友善' },
          rep_max: { name: '加基森', standing: '崇敬' },
          repeatable: true,
          src_items: [{ name: '水瓶', n: 2 }],
        },
      },
      atlas,
    );
    const quest = result.quests[0];
    assert.deepEqual(quest.relations.find((link) => link.label === '前置：全部完成')?.ids, [4, 5]);
    assert.deepEqual(
      quest.relations.find((link) => link.label === '前置：完成其中之一')?.ids,
      [6, 7],
    );
    assert.deepEqual(quest.relations.find((link) => link.label === '后续任务')?.ids, [2]);
    assert.ok(quest.restrictions.includes('可重复完成'));
    assert.match(quest.availabilityNote!, /尚未开放/);
    assert.ok(quest.supplied[0].includes('信号枪'));
    assert.equal(quest.category, '职业');
  });
  it('uses valid map coordinates only and preserves distinct objective references', () => {
    const data = {
      _meta: { build: 'fixture', built_at: '', total: 1 },
      reward_items: {},
      quests: [{ ...base, goals: [{ id: 9, name: '素材', n: 2, type: 'item', oid: 10 }] }],
    };
    const result = buildCatalog(
      data,
      { 1: { start: [{ name: 'NPC', kind: 'npc' }], end: [{ name: '终点', kind: 'npc' }] } },
      {
        ...atlas,
        quest_maps: {
          1: [
            {
              map: 1446,
              marks: [
                { k: 'start', name: 'NPC', x: 0.2, y: 0.3, src: 'questie' },
                { k: 'obj', by: [{ name: '怪物' }], oid: 10, x: 0.4, y: 0.5, place: '沙漠' },
                { k: 'end', name: '终点', x: 1.1, y: 0.2 },
                { k: 'unknown', x: 0.2, y: 0.2 },
              ],
            },
            { map: 9999, marks: [{ k: 'start', name: '不应显示' }] },
          ],
        },
      },
    );
    assert.equal(result.quests[0].locations[0].x, 20);
    assert.equal(result.quests[0].locations[1].goalIndex, 0);
    assert.equal(result.quests[0].locations[2].x, undefined);
    assert.equal(result.quests[0].locations.length, 3);
  });
  it('uses temporary facts only when official facts are absent, and includes unknown areas', () => {
    const result = buildCatalog(
      {
        _meta: { build: 'fixture', built_at: '', total: 3 },
        reward_items: {},
        quests: [
          {
            id: 70000,
            name: '旧记录',
            listed: true,
            placeholder: false,
            tmp: {
              level: 45,
              min_level: 40,
              zone: { id: 99, name: '未知区域' },
              giver: '道具',
              giver_kind: 'item',
              type: '地下城',
              next: 2,
            },
          },
          {
            id: 2,
            name: '新任务',
            listed: true,
            placeholder: false,
            source: 'cache',
            start_items: [{ id: 12, name: '密信' }],
            new: true,
          },
          { ...base, id: 3, source: 'db2', category: { id: 1, name: '专业' }, provided: 999 },
        ],
      },
      {
        70000: { goals: [{ name: '材料', type: 'item' }], text: ['取得材料。'] },
        2: { goals: [{ name: '过时目标', type: 'item' }], text: ['过时描述'] },
        3: { skill: { name: '裁缝', value: 200 } },
      },
      atlas,
    );
    assert.equal(result.quests[0].goals[0].name, '材料');
    assert.equal(result.quests[0].category, '地下城');
    assert.match(result.quests[0].availabilityNote!, /旧赛季/);
    assert.equal(result.quests[1].objective, '');
    assert.equal(result.quests[1].goals.length, 0);
    assert.equal(result.quests[1].level, null);
    assert.equal(result.quests[2].category, '专业');
    assert.ok(result.zones.some((zone) => zone.id === 'area-99' && !zone.mapId));
  });
  it('rejects empty, malformed and duplicate quest identifiers', () => {
    const data = {
      _meta: { build: 'fixture', built_at: '', total: 1 },
      reward_items: {},
      quests: [base],
    };
    assert.throws(() => buildCatalog({ ...data, quests: [] }, {}, atlas), /empty or invalid/);
    assert.throws(
      () => buildCatalog({ ...data, quests: [base, base] }, {}, atlas),
      /invalid or duplicate/,
    );
    assert.throws(
      () => buildCatalog({ ...data, quests: [{ ...base, id: -1 }] }, {}, atlas),
      /invalid or duplicate/,
    );
  });
  it('normalizes game formatting and defines the inclusive level interval', () => {
    assert.equal(
      cleanText('你好，$n。$B$B$G朋友:女士; |cffffffff文字|r $c'),
      '你好，冒险者。\n\n朋友 文字 角色',
    );
    assert.equal(cleanText(undefined), '');
    for (const [level, min] of [
      [40, 35],
      [60, 50],
      [62, 58],
      [-1, 40],
    ])
      assert.equal(inLevelingScope(level, min), true);
    for (const [level, min] of [
      [39, 30],
      [61, 61],
      [null, null],
    ])
      assert.equal(inLevelingScope(level, min), false);
  });
});

describe('snapshot completeness and local assets', () => {
  it('keeps curated follow-ups attached to the correct region and hand-in actor', () => {
    const mushroom = questById.get(2641)!;
    assert.equal(mushroom.locations[mushroom.steps[1].locationIndex!].zoneId, 'map-1425');
    const hive = questById.get(82)!;
    assert.equal(hive.locations[hive.steps.at(-1)!.locationIndex!].name, '炼金师匹斯特苏格');
    const repair = questById.get(4244)!;
    assert.ok(repair.locations.every((location) => location.zoneId === 'ungoro'));
    assert.ok(questById.get(4491)!.steps.some((step) => step.body.includes('先选中他')));
  });
  it('accounts for every eligible source row exactly once', () => {
    assert.equal(
      quests.length,
      catalogMetadata.counts.listed - catalogMetadata.counts.excludedAlliance,
    );
    assert.equal(quests.length, snapshot.quests.length);
    assert.deepEqual(
      new Set(quests.map((quest) => quest.id)),
      new Set(snapshot.quests.map((quest) => quest.id)),
    );
    assert.ok(quests.every((quest) => quest.faction !== '联盟'));
    assert.equal(questById.get(7815)?.zoneId, 'map-1425');
    assert.ok(questById.get(87451)?.isNew);
    for (const id of [2605, 1690, 992, 1560, 4243, 4492, 4502, 974, 8460, 5156, 6603, 5082])
      assert.equal(questById.get(id)?.contentKind, 'curated');
  });
  it('preserves all source location references and never ships a broken local map', () => {
    const zoneIds = new Set(zones.map((zone) => zone.id));
    for (const zone of zones)
      if (zone.mapId) {
        const path = new URL(`../public/maps/${zone.mapId}.webp`, import.meta.url);
        assert.ok(existsSync(path));
        assert.equal(readFileSync(path).toString('ascii', 8, 12), 'WEBP');
      }
    for (const quest of quests)
      for (const location of quest.locations)
        if (location.zoneId) assert.ok(zoneIds.has(location.zoneId));
    assert.equal(questById.get(4502)?.locations[0].zoneId, 'map-1413');
  });
});
