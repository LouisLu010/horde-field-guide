import type { Atlas, SourceData, Temporary } from './sync-quests.ts';

interface Actor {
  id: number;
  kind: string;
  quest: number;
}
interface Spawn {
  id: number;
  kind: string;
  map: number;
  x: number;
  y: number;
}
interface Frame {
  ui_map: number;
  map: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
}
export interface Supplement {
  quest: { id: number; side?: number }[];
  quest_start: Actor[];
  quest_end: Actor[];
  npc: { id: number; name: string }[];
  object: { id: number; name: string }[];
  spawn: Spawn[];
  ui_map: Frame[];
  mechanic: { quest: number; kind: string }[];
}

export function worldToPercent(point: Spawn, frame: Frame) {
  if (point.map !== frame.map || frame.right === frame.left || frame.bottom === frame.top)
    return null;
  // 游戏世界 x 指北、y 指西；地图横向使用 y，纵向使用 x。
  const x = (point.y - frame.left) / (frame.right - frame.left);
  const y = (point.x - frame.top) / (frame.bottom - frame.top);
  return Number.isFinite(x) && Number.isFinite(y) && x >= 0 && x <= 1 && y >= 0 && y <= 1
    ? { x, y }
    : null;
}

export function enrichSources(
  source: SourceData,
  sourceTemporary: Record<string, Temporary>,
  sourceAtlas: Atlas,
  supplement: Supplement,
) {
  const data = structuredClone(source);
  const temporary = structuredClone(sourceTemporary);
  const atlas = structuredClone(sourceAtlas);
  const counts = { faction: 0, starts: 0, ends: 0, locations: 0, mechanics: 0 };
  const names = new Map<string, string>();
  const remember = (kind: string, id: number | undefined, name: string | undefined) => {
    if (!id || !name) return;
    const key = `${kind === 'obj' ? 'object' : kind}:${id}`;
    if (!names.has(key) || /[\u3400-\u9fff]/.test(name)) names.set(key, name);
  };
  for (const person of supplement.npc) remember('npc', person.id, person.name);
  for (const person of supplement.object) remember('object', person.id, person.name);
  for (const [id, item] of Object.entries(data.reward_items))
    remember('item', Number(id), item.name);
  for (const tmp of Object.values(temporary))
    for (const actor of [...(tmp.start ?? []), ...(tmp.end ?? [])])
      remember(actor.kind, actor.id, actor.name);
  for (const quest of data.quests) {
    for (const goal of quest.goals ?? [])
      remember(goal.type === 'creature' ? 'npc' : goal.type, goal.id, goal.name);
    for (const item of quest.start_items ?? []) remember('item', item.id, item.name);
  }
  for (const views of Object.values(atlas.quest_maps))
    for (const view of views)
      for (const mark of view.marks) {
        remember(mark.who ?? '', mark.who_id, mark.name);
        for (const actor of mark.by ?? []) remember(actor.who ?? '', actor.id, actor.name);
      }
  const index = <T>(items: T[], key: (item: T) => string | number) => {
    const result = new Map<string | number, T[]>();
    for (const item of items) {
      const id = key(item);
      const rows = result.get(id) ?? [];
      rows.push(item);
      result.set(id, rows);
    }
    return result;
  };
  const sources = new Map(supplement.quest.map((quest) => [quest.id, quest]));
  const starts = index(supplement.quest_start, (actor) => actor.quest);
  const ends = index(supplement.quest_end, (actor) => actor.quest);
  const spawns = index(supplement.spawn, (point) => `${point.kind}:${point.id}`);
  const mechanics = index(supplement.mechanic, (mechanic) => mechanic.quest);
  const frames = supplement.ui_map.filter((frame) =>
    atlas.maps.some(
      (map) =>
        map.id === frame.ui_map && map.art && map.type !== 'continent' && map.type !== 'world',
    ),
  );

  for (const quest of data.quests) {
    if (!quest.listed || quest.placeholder) continue;
    const extra = sources.get(quest.id);
    const fields: string[] = [];
    if (!quest.side && !quest.tmp?.side && (extra?.side === 1 || extra?.side === 2)) {
      quest.tmp = { ...quest.tmp, side: extra.side === 1 ? '联盟' : '部落' };
      fields.push('阵营');
      counts.faction++;
    }
    if ((quest.side ?? quest.tmp?.side) === '联盟') continue;
    const tmp = (temporary[quest.id] ??= {});
    for (const [kind, people] of [
      ['start', starts.get(quest.id)],
      ['end', ends.get(quest.id)],
    ] as const) {
      const hasPrimaryStart = kind === 'start' && (quest.tmp?.giver || quest.start_items?.length);
      if (!tmp[kind]?.length && !hasPrimaryStart && people?.length) {
        tmp[kind] = people.map((actor) => ({
          id: actor.id,
          kind: actor.kind,
          name:
            names.get(`${actor.kind}:${actor.id}`) ??
            `${actor.kind === 'npc' ? 'NPC' : actor.kind === 'item' ? '物品' : '物件'} #${actor.id}`,
        }));
        fields.push(kind === 'start' ? '接取人' : '交付人');
        counts[kind === 'start' ? 'starts' : 'ends']++;
      }
      for (const actor of tmp[kind] ?? []) {
        if (!actor.id || !['npc', 'object'].includes(actor.kind)) continue;
        const existing = atlas.quest_maps[quest.id] ?? [];
        if (
          existing.some((view) =>
            view.marks.some(
              (mark) => mark.k === kind && (mark.who_id === actor.id || mark.name === actor.name),
            ),
          )
        )
          continue;
        const positions = spawns.get(`${actor.kind}:${actor.id}`) ?? [];
        // 每个区域只给一个已知刷新点；不取平均值，不把副本坐标投到户外地图。
        const placed = new Set<number>();
        for (const point of positions) {
          const candidates = frames
            .flatMap((frame) => {
              const pct = worldToPercent(point, frame);
              return pct
                ? [
                    {
                      frame,
                      pct,
                      area: Math.abs((frame.right - frame.left) * (frame.bottom - frame.top)),
                    },
                  ]
                : [];
            })
            .sort((a, b) => a.area - b.area);
          const candidate = candidates[0];
          if (!candidate || placed.has(candidate.frame.ui_map)) continue;
          placed.add(candidate.frame.ui_map);
          const mapId = candidate.frame.ui_map;
          let view = existing.find((view) => view.map === mapId);
          if (!view) {
            view = { map: mapId, marks: [] };
            existing.push(view);
          }
          view.marks.push({
            k: kind,
            who_id: actor.id,
            who: actor.kind,
            name: actor.name,
            x: candidate.pct.x,
            y: candidate.pct.y,
            src: 'polestar-data',
          });
          counts.locations++;
        }
        if (placed.size) {
          atlas.quest_maps[quest.id] = existing;
          if (!fields.includes('地点')) fields.push('地点');
        }
      }
    }
    const kinds = [
      ...new Set(
        (mechanics.get(quest.id) ?? [])
          .map((mechanic) => mechanic.kind)
          .filter((kind) => kind !== 'other'),
      ),
    ];
    if (kinds.length) {
      quest.mechanics = kinds;
      fields.push('操作提示');
      counts.mechanics++;
    }
    if (fields.length) quest.supplementFields = fields;
  }
  return { data, temporary, atlas, counts };
}
