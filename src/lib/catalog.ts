import type { CatalogGoal, CatalogRecord, Quest, QuestStep } from '../types.ts';

const mechanicTips: Record<string, { title: string; body: string }> = {
  'object-click': {
    title: '需要与场景物件互动',
    body: '留意可点击的箱子、文书或机关。到达位置后检查物件名称，靠近再互动，仅击败附近敌人可能不会推进任务。',
  },
  'group/elite': {
    title: '留意精英或组队要求',
    body: '出发前看目标等级与精英标记。若单人难以应对，可以先组队再尝试。',
  },
  timed: {
    title: '这条任务有时间限制',
    body: '接取后查看游戏内倒计时，准备好补给和任务道具再开始。计时结束或任务失败时，先核对日志中的重新接取条件。',
  },
  'use-item-at-place': {
    title: '到位置后还要使用物品',
    body: '找到任务要求的区域后，打开背包使用对应道具。不能使用时先读游戏提示，再调整站位。',
  },
  'multi-step-in-one-objective': {
    title: '一项目标里可能包含多个操作',
    body: '把完整任务目标读完，交谈、互动或事件结束后再看日志计数；不要只完成第一项动作就返回。',
  },
  'use-item-on-mob': {
    title: '道具需要对准指定目标',
    body: '先选中任务要求的生物，再使用任务物品。目标是否需要存活、削弱或死亡，以任务文字和游戏提示为准。',
  },
  'vendor-buy': {
    title: '可能需要购买任务材料',
    body: '检查任务指向的商人货单与所需物品名称。先看背包和商人，不必只在地图标记处反复打怪。',
  },
  'delayed-offer': {
    title: '后续可能需要等待',
    body: '交谈后留在附近观察对话和动作，等 NPC 完成事件再查看任务标记。不要立即放弃或重复接取。',
  },
  escort: {
    title: '这是护送流程',
    body: '接任务后留意护送对象，保持能够看见并保护它的距离。到终点后等待对话或事件完成，再查看日志和交付。',
  },
  'item-from-other-quest': {
    title: '道具可能来自其他任务',
    body: '先查看前置与相关任务，并检查背包中的任务道具。不要把任务提供的物品误当作普通怪物掉落去刷。',
  },
  crafted: {
    title: '材料涉及专业制作',
    body: '查看所需材料的专业制作来源；自己不会制作时，可寻找会制作的玩家或查看交易渠道。地图掉落点只是部分来源。',
  },
  'summon-by-item': {
    title: '先使用物品召唤目标',
    body: '按任务要求带齐召唤物品，在指定位置使用后再观察目标出现。单纯等在地图标记处可能没有效果。',
  },
  'event-start': {
    title: '需要先触发事件',
    body: '到场后留意 NPC 对话选项或可交互物件。事件开始后，等待任务日志的状态变化再离开。',
  },
};

export function goalAction(goal: CatalogGoal): string {
  if (goal.description) return `${goal.description}${goal.count > 1 ? ` × ${goal.count}` : ''}`;
  const action =
    goal.type === 'item'
      ? '收集'
      : goal.type === 'creature'
        ? '击败'
        : goal.type === 'talk'
          ? '交谈：'
          : '完成：';
  return `${action}${goal.name}${goal.count > 1 ? ` × ${goal.count}` : ''}`;
}

export function buildQuest(record: CatalogRecord, reviewedAt: string): Quest {
  const locations = record.locations.length
    ? record.locations
    : [
        {
          name: '地点待补充',
          area: `${record.zoneName}，具体位置尚未收录`,
          kind: 'target' as const,
        },
      ];
  const startIndex = locations.findIndex((location) => location.kind === 'start');
  const endIndex = locations.findIndex((location) => location.kind === 'end');
  const firstTarget = locations.findIndex((location) => location.kind === 'target');
  const starts = record.starts.length
    ? record.starts
    : locations
        .filter((location) => location.kind === 'start')
        .map((location) => ({ name: location.name, kind: 'npc' }));
  const ends = record.ends.length
    ? record.ends
    : locations
        .filter((location) => location.kind === 'end')
        .map((location) => ({ name: location.name, kind: 'npc' }));
  const hasObjective = Boolean(
    (record.objective && !/^<[^>]+>$/.test(record.objective)) || record.goals.length,
  );
  const knownName = (name: string) => !/^(物件|NPC|生物|任务|目标)\s*#?\d+$/.test(name);
  const complete =
    hasObjective &&
    starts.some((person) => knownName(person.name)) &&
    ends.some((person) => knownName(person.name));
  const objective =
    record.objective ||
    record.goals.map(goalAction).join('；') ||
    '资料中暂未提供任务目标，请先核对游戏内任务日志。';
  const where = (index: number) => (index >= 0 ? { locationIndex: index } : {});
  const steps: QuestStep[] = [
    {
      title: starts.some((person) => person.kind === 'item')
        ? '检查起始物品，接取任务'
        : starts.length
          ? '找到接任务的人或物件'
          : '先核对接取方式',
      body: starts.length
        ? starts
            .map((person) =>
              person.kind === 'item'
                ? `任务由「${person.name}」触发。获得物品后，在背包里查看并使用它。`
                : `与「${person.name}」互动，核对任务名称和 ID ${record.id}，确认任务已进入日志。`,
            )
            .join(' ')
        : '来源尚未提供接取人或起始物品。先在游戏内确认任务已接；可展开下方原始资料继续查找。',
      ...where(startIndex),
    },
  ];
  if (record.goals.length) {
    for (const [index, goal] of record.goals.entries()) {
      const targets = locations
        .map((location, i) => ({ location, i }))
        .filter(({ location }) => location.kind === 'target' && location.goalIndex === index);
      const places = [
        ...new Set(targets.map(({ location }) => `${location.area}（${location.name}）`)),
      ];
      steps.push({
        title: goalAction(goal),
        body: [
          places.length
            ? `参考地点：${places.join('；')}。同一目标的多处标记是查找位置，不表示必须全部跑一遍。`
            : '此项目暂无匹配的目标坐标，按上方任务目标中的地点说明寻找。',
          goal.type === 'item'
            ? `核对背包中的「${goal.name}」与日志数量${goal.count > 0 ? `（需要 ${goal.count}）` : ''}。材料可能有制作、购买或其他来源，地图只列已知参考点；交付前不要丢弃所需道具。`
            : '完成对应操作后，查看任务日志的这一项是否更新；目标可能包含交谈或使用物品，请按上方完整任务目标行动。',
        ].join(' '),
        ...where(targets[0]?.i ?? -1),
      });
    }
  } else {
    steps.push({
      title: hasObjective ? '按任务目标完成这一阶段' : '补查任务目标',
      body: objective,
      ...where(firstTarget >= 0 ? firstTarget : endIndex),
    });
  }
  steps.push({
    title: ends.length ? '确认完成，前往交付地点' : '核对日志里的交付方式',
    body: ends.length
      ? `先确认日志中所有目标都已完成，再找「${ends.map((person) => person.name).join('／')}」交付。任务奖励或后续阶段以游戏显示为准。`
      : '交付人或交付方式尚未收录。请查看游戏内任务日志，或打开本页的原始资料；不要假定要回最初接任务的地方。',
    ...where(endIndex),
  });
  const type =
    record.mechanics?.includes('escort') || /护送/.test(record.objective)
      ? '护送'
      : record.goals.some((goal) => goal.type === 'item')
        ? '收集'
        : record.goals.some((goal) => goal.type === 'creature')
          ? '击杀'
          : /使用/.test(record.objective)
            ? '使用物品'
            : '任务';
  return {
    id: record.id,
    name: record.name,
    zoneId: record.zoneId,
    level: record.level,
    minLevel: record.minLevel,
    type,
    summary:
      record.objective ||
      record.goals.map(goalAction).join('；') ||
      '目标资料待补充，可查看已有接取条件与来源。',
    objective,
    keywords: [
      record.zoneName,
      ...record.starts.map((person) => person.name),
      ...record.ends.map((person) => person.name),
      ...record.supplied,
      ...record.goals.map((goal) => goal.name),
      ...record.restrictions,
    ],
    prerequisites: `${record.minLevel !== null && record.minLevel > 0 ? `最低 ${record.minLevel} 级。` : '最低等级尚未确认。'}${record.relations.some((link) => link.label.startsWith('前')) ? '先查看下方前置与前序任务。' : '来源未列出额外前置，不代表没有其他接取条件。'}${record.restrictions.join('；')}`,
    supplies: record.supplied.length
      ? record.supplied.join('；')
      : '来源没有列出额外携带道具；请按任务目标保留所需物品，并留出背包空间。',
    locations,
    steps,
    tips: [
      ...(record.mechanics ?? []).flatMap((kind) =>
        mechanicTips[kind] ? [mechanicTips[kind]] : [],
      ),
      {
        title: complete ? '地图标记和游戏里不一致？' : '有些资料还没补齐',
        body: complete
          ? '先确认任务 ID 和阶段。参考点可能是活动区域或地下空间的平面位置；进洞、登山及具体行走路线需要结合游戏地形判断。'
          : '已展示来源中能确认的内容。缺失的接取人、目标或交付地点不会自行补造，可从原始资料继续核对。',
      },
    ],
    sourceUrl: `https://wuxianwow.com/quest/${record.id}`,
    reviewedAt,
    contentKind: complete ? 'reference' : 'incomplete',
    isNew: record.isNew,
    scope: record.scope,
    category: record.category,
    relations: record.relations,
    restrictions: record.restrictions,
    availabilityNote: record.availabilityNote,
    faction: record.faction,
    dataSources: record.sources,
    supplementFields: record.supplementFields,
  };
}
