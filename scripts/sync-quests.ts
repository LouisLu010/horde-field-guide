import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { CatalogRecord, Location, Zone } from '../src/types.ts';
import { enrichSources, type Supplement } from './supplement.ts';

type Goal = { id?: number; name?: string; desc?: string; n?: number; type: string; oid?: number };
type Person = { id?: number; name: string; kind: string };
export interface Temporary {
  level?: number;
  min_level?: number;
  side?: string;
  giver?: string;
  giver_kind?: string;
  zone?: { id: number; name: string };
  type?: string;
  category?: { id: number; name: string };
  prev?: number[];
  next?: number;
  start?: Person[];
  end?: Person[];
  goals?: Goal[];
  text?: string[];
  pre?: { all?: number[]; any?: number[] };
  parent?: number;
  excl?: number[];
  classes?: string[];
  races?: string[];
  skill?: { name: string; value: number };
  rep_min?: { name: string; standing: string };
  rep_max?: { name: string; standing: string };
  src_items?: { name: string; n?: number }[];
  repeatable?: boolean;
  src?: string;
}
interface SourceQuest {
  id: number;
  name: string;
  listed: boolean;
  placeholder: boolean;
  source?: string;
  level?: number;
  min_level?: number;
  side?: string;
  new?: boolean;
  tmp?: Temporary;
  cache_texts?: string[];
  goals?: Goal[];
  prev?: number[];
  next?: number;
  provided?: number;
  start_items?: { id: number; name: string }[];
  time_limit?: number;
  zone?: { id: number; name: string };
  type?: string;
  category?: { id: number; name: string };
  supplementFields?: string[];
  mechanics?: string[];
}
interface SourceMetadata {
  build: string;
  built_at: string;
  total: number;
  new_rule?: string;
  thirdparty_pscorr?: { remove?: { id: number }[] };
}
export interface SourceData {
  _meta: SourceMetadata;
  quests: SourceQuest[];
  reward_items: Record<string, { name: string }>;
  zone_groups?: { zones: Record<string, string> };
}
interface Mark {
  k: string;
  name?: string;
  place?: string;
  src?: string;
  i?: number;
  oid?: number;
  x?: number;
  y?: number;
  by?: { name: string; id?: number; who?: string }[];
  who_id?: number;
  who?: string;
}
export interface Atlas {
  _meta: { build: string };
  maps: { id: number; name: string; area_id: number | null; type: string; art?: string }[];
  quest_maps: Record<string, { map: number; marks: Mark[] }[]>;
}

const ORIGIN = 'https://wuxianwow.com';
const namedZones: Record<number, string> = {
  1446: 'tanaris',
  1449: 'ungoro',
  1448: 'felwood',
  1452: 'winterspring',
};
const zoneId = (id: number) => namedZones[id] ?? `map-${id}`;

export function cleanText(text: string | undefined): string {
  return (text ?? '')
    .replace(/\$B/gi, '\n')
    .replace(/\$[nN]/g, '冒险者')
    .replace(/\$[cCrR]/g, '角色')
    .replace(/\$[gG]([^:;]*):([^;]*);/g, '$1')
    .replace(/\|c[0-9a-f]{8}|\|r/gi, '')
    .trim();
}

export function inLevelingScope(level: number | null, minimum: number | null): boolean {
  return (
    (level !== null && level >= 40 && level <= 60) ||
    (minimum !== null && minimum >= 40 && minimum <= 60)
  );
}

export function buildCatalog(data: SourceData, temporary: Record<string, Temporary>, atlas: Atlas) {
  if (
    !Array.isArray(data.quests) ||
    !data.quests.length ||
    !Array.isArray(atlas.maps) ||
    !atlas.maps.length
  )
    throw new Error('Source data is empty or invalid');
  const ids = new Set<number>();
  for (const row of data.quests) {
    if (
      !Number.isSafeInteger(row.id) ||
      row.id <= 0 ||
      ids.has(row.id) ||
      typeof row.name !== 'string'
    )
      throw new Error('Source contains an invalid or duplicate quest');
    ids.add(row.id);
  }
  const maps = new Map(atlas.maps.map((map) => [map.id, map]));
  const zones: Zone[] = atlas.maps
    .filter((map) => map.art && map.type !== 'world' && map.type !== 'continent')
    .map((map) => ({
      id: zoneId(map.id),
      name: map.name,
      shortName: map.name,
      mapId: map.id,
      color: '#6d7957',
    }));
  const removed = new Set(data._meta.thirdparty_pscorr?.remove?.map((row) => row.id) ?? []);
  const relations = new Map<number, Set<number>>();
  // 反向索引只表示后续线索，不把“其中之一”误当成“全部完成”。
  for (const row of data.quests) {
    const extra = temporary[row.id] ?? {};
    for (const prev of [
      ...(row.prev ?? row.tmp?.prev ?? []),
      ...(extra.pre?.all ?? []),
      ...(extra.pre?.any ?? []),
    ]) {
      if (prev === row.id) continue;
      const next = relations.get(prev) ?? new Set<number>();
      next.add(row.id);
      relations.set(prev, next);
    }
  }
  const included = data.quests.filter(
    (row) => row.listed && !row.placeholder && (row.side ?? row.tmp?.side) !== '联盟',
  );
  const quests: CatalogRecord[] = included.map((row) => {
    const tmp = row.tmp ?? {};
    const extra = temporary[row.id] ?? {};
    const level = row.level ?? tmp.level ?? null;
    const minLevel = row.min_level ?? tmp.min_level ?? null;
    const area = row.zone ?? tmp.zone;
    const map = atlas.maps.find((map) => map.area_id === area?.id);
    const primaryId = map ? zoneId(map.id) : area ? `area-${area.id}` : 'other';
    if (!zones.some((zone) => zone.id === primaryId))
      zones.push({
        id: primaryId,
        name: area?.name ?? '其他地区',
        shortName: area?.name ?? '其他地区',
        color: '#6d7957',
      });
    const sourceGoals = row.goals ?? (row.source === 'cache' ? [] : (extra.goals ?? []));
    const goals = sourceGoals.map((goal) => ({
      id: goal.id,
      name: goal.name ?? goal.desc ?? `目标 ${goal.id ?? goal.oid ?? ''}`,
      count: goal.n ?? 1,
      type: goal.type,
      description: goal.desc,
      objectiveId: goal.oid,
    }));
    const locations: Location[] = [];
    for (const view of atlas.quest_maps[row.id] ?? []) {
      const locationMap = maps.get(view.map);
      if (!locationMap || !zones.some((zone) => zone.id === zoneId(view.map))) continue;
      for (const mark of view.marks) {
        if (!['start', 'end', 'obj'].includes(mark.k)) continue;
        const goalIndex =
          mark.oid !== undefined
            ? goals.findIndex((goal) => goal.objectiveId === mark.oid)
            : mark.i;
        const location: Location = {
          name:
            mark.name ??
            mark.by?.map((person) => person.name).join('、') ??
            goals[goalIndex ?? -1]?.name ??
            '任务目标区域',
          area: [locationMap.name, mark.place].filter(Boolean).join(' · '),
          zoneId: zoneId(view.map),
          kind: mark.k === 'obj' ? 'target' : (mark.k as 'start' | 'end'),
          source: mark.src ?? 'source',
          ...(goalIndex !== undefined && goalIndex >= 0 ? { goalIndex } : {}),
        };
        if (
          Number.isFinite(mark.x) &&
          Number.isFinite(mark.y) &&
          mark.x! >= 0 &&
          mark.x! <= 1 &&
          mark.y! >= 0 &&
          mark.y! <= 1
        ) {
          location.x = Math.round(mark.x! * 1000) / 10;
          location.y = Math.round(mark.y! * 1000) / 10;
        }
        if (!locations.some((previous) => JSON.stringify(previous) === JSON.stringify(location)))
          locations.push(location);
      }
    }
    const startItems = row.start_items ?? [];
    const starts = extra.start?.length
      ? extra.start
      : startItems.length
        ? startItems.map((item) => ({ ...item, kind: 'item' }))
        : tmp.giver
          ? [{ name: tmp.giver, kind: tmp.giver_kind ?? 'npc' }]
          : [];
    const ends = extra.end ?? [];
    for (const [people, kind] of [
      [starts, 'start'],
      [ends, 'end'],
    ] as const) {
      for (const person of people) {
        if (!locations.some((location) => location.kind === kind && location.name === person.name))
          locations.push({
            name: person.name,
            area:
              person.kind === 'item'
                ? '背包内的起始物品（获取地点见任务资料）'
                : '地点尚未收录，请查看游戏日志或原始资料',
            kind,
          });
      }
    }
    const links: CatalogRecord['relations'] = [];
    const addLinks = (label: string, values: number[] | undefined) => {
      const clean = [...new Set(values?.filter((id) => id > 0 && id !== row.id) ?? [])];
      if (clean.length) links.push({ label, ids: clean });
    };
    addLinks('前置：全部完成', extra.pre?.all);
    addLinks('前置：完成其中之一', extra.pre?.any);
    const conditions = [...(extra.pre?.all ?? []), ...(extra.pre?.any ?? [])];
    addLinks(
      '前序任务线索',
      (row.prev ?? tmp.prev)?.filter((id) => !conditions.includes(id)),
    );
    addLinks('需要正在进行', extra.parent ? [extra.parent] : []);
    addLinks('互斥任务', extra.excl);
    const explicitNext = row.next ?? tmp.next;
    addLinks('后续任务', [
      ...(explicitNext ? [explicitNext] : []),
      ...(relations.get(row.id) ?? []),
    ]);
    const restrictions = [
      extra.classes?.length ? `职业：${extra.classes.join('、')}` : '',
      extra.races?.length ? `种族：${extra.races.join('、')}` : '',
      extra.skill ? `专业：${extra.skill.name} ${extra.skill.value}` : '',
      extra.rep_min ? `声望：${extra.rep_min.name}达到${extra.rep_min.standing}` : '',
      extra.rep_max ? `声望上限：${extra.rep_max.name}低于${extra.rep_max.standing}` : '',
      extra.repeatable ? '可重复完成' : '',
      row.time_limit ? `限时：${row.time_limit} 秒（以游戏倒计时为准）` : '',
    ].filter(Boolean);
    const category = row.type ?? tmp.type ?? row.category?.name ?? tmp.category?.name;
    const group = extra.classes?.length
      ? '职业'
      : extra.skill
        ? '专业'
        : ['地下城', '团队', '精英', 'PvP', '世界事件'].includes(category ?? '')
          ? category!
          : area && data.zone_groups?.zones[area.id] === 'inst'
            ? '地下城'
            : '普通';
    const supplied = [
      ...(row.provided
        ? [
            `${data.reward_items[row.provided]?.name ?? goals.find((goal) => goal.id === row.provided)?.name ?? `任务物品 #${row.provided}`}（接任务时提供）`,
          ]
        : []),
      ...(extra.src_items ?? []).map(
        (item) => `${item.name}${item.n ? ` × ${item.n}` : ''}（需携带）`,
      ),
    ];
    const availabilityNote = removed.has(row.id)
      ? '社区更正指出此任务可能已替换或尚未开放。请先确认游戏中能否接取，不要仅凭坐标赶路。'
      : row.id >= 66000 && row.id < 83000 && !row.new
        ? '此编号处于旧赛季保留区间，来源未确认无限服开放状态；请先在游戏中核对。'
        : undefined;
    return {
      id: row.id,
      name: row.name,
      zoneId: primaryId,
      zoneName: area?.name ?? '其他地区',
      level,
      minLevel,
      objective: cleanText(
        row.cache_texts?.[0] ?? (row.source === 'cache' ? undefined : extra.text?.[0]),
      ),
      goals,
      locations,
      starts: starts.map(({ name, kind }) => ({ name, kind })),
      ends: ends.map(({ name, kind }) => ({ name, kind })),
      supplied,
      relations: links,
      restrictions,
      category: group,
      isNew: Boolean(row.new),
      scope: inLevelingScope(level, minLevel),
      faction: row.side ?? tmp.side ?? '双方／未标注限制',
      availabilityNote,
      sources: [
        ...new Set(
          [
            row.source === 'cache' ? 'server' : 'client',
            tmp.src,
            extra.src,
            ...(row.supplementFields?.length ? ['polestar-data'] : []),
            ...locations.map((location) => location.source),
          ].filter((source): source is string => Boolean(source)),
        ),
      ],
      mechanics: row.mechanics,
      supplementFields: row.supplementFields,
    };
  });
  const counts = {
    sourceTotal: data.quests.length,
    listed: data.quests.filter((row) => row.listed && !row.placeholder).length,
    imported: quests.length,
    leveling: quests.filter((row) => row.scope).length,
    newQuests: quests.filter((row) => row.isNew).length,
    levelingNew: quests.filter((row) => row.scope && row.isNew).length,
    uncertainAvailability: quests.filter((row) => row.availabilityNote).length,
    withoutObjective: quests.filter((row) => !row.objective && !row.goals.length).length,
    withLocations: quests.filter((row) =>
      row.locations.some((location) => location.x !== undefined),
    ).length,
    areas: new Set(quests.map((row) => row.zoneId)).size,
    excludedAlliance: data.quests.filter(
      (row) => row.listed && !row.placeholder && (row.side ?? row.tmp?.side) === '联盟',
    ).length,
  };
  return { quests, zones, counts };
}

async function main() {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const cacheDir = process.env.WOW_IMPORT_CACHE;
  const resources = ['quests.json', 'quests_tmp.json', 'atlas.json'];
  const inputs = await Promise.all(
    resources.map(async (name) => {
      const text = cacheDir
        ? await readFile(resolve(cacheDir, name), 'utf8')
        : await (async () => {
            const response = await fetch(`${ORIGIN}/data/${name}`, {
              signal: AbortSignal.timeout(60000),
            });
            if (!response.ok) throw new Error(`Fetch ${name} failed: ${response.status}`);
            return response.text();
          })();
      return {
        name,
        text,
        data: JSON.parse(text),
        sha256: createHash('sha256').update(text).digest('hex'),
      };
    }),
  );
  const [data, temporary, atlas] = inputs.map((input) => input.data);
  if (!data._meta?.build || inputs.some((input) => input.data._meta?.build !== data._meta.build))
    throw new Error('Source build mismatch; existing snapshot has not been changed');
  const supplementCommit = '07a8b86bafd0228eccc40b2df7a8fd85062d4adc';
  const supplementRoot = `https://raw.githubusercontent.com/fitzforge/polestar/${supplementCommit}/forever-db/`;
  const supplementTables = [
    'quest',
    'quest_start',
    'quest_end',
    'npc',
    'object',
    'spawn',
    'ui_map',
    'mechanic',
  ];
  const supplementInputs = await Promise.all(
    ['index.json', ...supplementTables.map((name) => `data/${name}.jsonl`)].map(async (path) => {
      const name = path.split('/').at(-1)!;
      const text = cacheDir
        ? await readFile(resolve(cacheDir, `polestar-${name}`), 'utf8')
        : await (async () => {
            const response = await fetch(`${supplementRoot}${path}`, {
              signal: AbortSignal.timeout(60000),
            });
            if (!response.ok) throw new Error(`Supplement ${name} failed: ${response.status}`);
            return response.text();
          })();
      return {
        name,
        url: `${supplementRoot}${path}`,
        sha256: createHash('sha256').update(text).digest('hex'),
        data: name.endsWith('.jsonl')
          ? text
              .trim()
              .split('\n')
              .filter(Boolean)
              .map((line) => JSON.parse(line))
          : JSON.parse(text),
      };
    }),
  );
  const supplement = Object.fromEntries(
    supplementInputs.slice(1).map((input) => [input.name.replace('.jsonl', ''), input.data]),
  ) as unknown as Supplement;
  const enriched = enrichSources(data, temporary.quests, atlas, supplement);
  const result = buildCatalog(enriched.data, enriched.temporary, enriched.atlas);
  // 先获取所有依赖，任何失败均保留上一份可用任务快照。
  await mkdir(resolve(root, 'public/maps'), { recursive: true });
  for (let offset = 0; offset < result.zones.length; offset += 4) {
    await Promise.all(
      result.zones.slice(offset, offset + 4).map(async (zone) => {
        if (!zone.mapId) return;
        const path = resolve(root, `public/maps/${zone.mapId}.webp`);
        try {
          const existing = await readFile(path);
          if (existing.toString('ascii', 8, 12) === 'WEBP') return;
        } catch {
          /* 尚未下载 */
        }
        const response = await fetch(`${ORIGIN}/data/maps/${zone.mapId}.webp`, {
          signal: AbortSignal.timeout(30000),
        });
        if (!response.ok) throw new Error(`Map ${zone.mapId} download failed: ${response.status}`);
        const image = Buffer.from(await response.arrayBuffer());
        if (image.toString('ascii', 8, 12) !== 'WEBP')
          throw new Error(`Map ${zone.mapId} is not a WebP image`);
        await writeFile(path, image);
      }),
    );
  }
  const metadata = {
    build: data._meta.build,
    sourceBuiltAt: data._meta.built_at,
    importedAt: new Date().toISOString().slice(0, 10),
    scope:
      '来源中列出且有名称、未标为占位、未明确限定联盟的任务；40～60 级范围按任务等级或最低接取等级筛选。未标阵营不能保证任何部落角色均可接。',
    newRule: data._meta.new_rule,
    sources: inputs.map(({ name, sha256 }) => ({ url: `${ORIGIN}/data/${name}`, sha256 })),
    supplement: {
      name: 'Polestar forever-db',
      commit: supplementCommit,
      build: supplementInputs[0].data.clientBuild,
      version: supplementInputs[0].data.version,
      counts: enriched.counts,
      sources: supplementInputs.map(({ url, sha256 }) => ({ url, sha256 })),
    },
    counts: result.counts,
  };
  const path = resolve(root, 'src/data/catalog.json');
  await writeFile(
    `${path}.tmp`,
    JSON.stringify({ metadata, zones: result.zones, quests: result.quests }),
  );
  await rename(`${path}.tmp`, path);
  console.log(JSON.stringify(metadata, null, 2));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : 'Quest import failed');
    process.exitCode = 1;
  });
}
