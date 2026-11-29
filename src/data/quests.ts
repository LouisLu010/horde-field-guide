import type { CatalogRecord, Quest, Zone } from '../types.ts';
import snapshot from './catalog.json' with { type: 'json' };
import { buildQuest } from '../lib/catalog.ts';
import { guideAdditions } from './guide-additions.ts';

const curatedZones: Zone[] = [
  { id: 'tanaris', name: '塔纳利斯', shortName: '塔纳利斯', mapId: 1446, color: '#b58b4b' },
  { id: 'ungoro', name: '安戈洛环形山', shortName: '安戈洛', mapId: 1449, color: '#647d54' },
  { id: 'felwood', name: '费伍德森林', shortName: '费伍德', mapId: 1448, color: '#6d7957' },
  { id: 'winterspring', name: '冬泉谷', shortName: '冬泉谷', mapId: 1452, color: '#7e91a2' },
];

// 任务目标核对社区导出的客户端数据；坐标仍为社区参考，不等同于游戏内实测。
const source = (id: number) => ({
  sourceUrl: `https://wuxianwow.com/quest/${id}`,
  reviewedAt: '2026-11-29',
});

const curatedQuests: Quest[] = [
  {
    id: 2605,
    name: '口渴的地精',
    zoneId: 'tanaris',
    level: 49,
    minLevel: 44,
    type: '收集',
    summary: '去灌木谷，找露水收集者。',
    objective: '取得 1 个饱满的露水腺，交给加基森的马林·诺格弗格。',
    keywords: ['露水腺', '露水收集者', '马林', '诺格弗格', '加基森', '灌木谷', '2605'],
    prerequisites: '44 级可接。若 NPC 没有任务，请核对角色等级和任务日志；此处不推断额外前置。',
    supplies: '不需要使用特殊任务物品，给背包留一个空格。',
    locations: [
      { name: '马林·诺格弗格', area: '加基森', zoneId: 'tanaris', x: 51.8, y: 28.7, kind: 'start' },
      {
        name: '灌木露水收集者',
        area: '灌木谷',
        zoneId: 'tanaris',
        x: 29.3,
        y: 66.0,
        kind: 'target',
      },
    ],
    steps: [
      {
        title: '在加基森接任务',
        body: '找到马林·诺格弗格，接下「口渴的地精」。先确认任务已经出现在任务日志里。',
        locationIndex: 0,
      },
      {
        title: '往西南走，到灌木谷',
        body: '打开塔纳利斯地图，找到西南方向的灌木谷。留意大片仙人掌，目标在这一带活动。',
        locationIndex: 1,
      },
      {
        title: '击败露水收集者，拾取露水腺',
        body: '确认怪物名称是「灌木露水收集者」。击败后拾取战利品，直到背包里有 1 个「饱满的露水腺」。',
        locationIndex: 1,
      },
      {
        title: '回加基森交任务',
        body: '带着露水腺返回马林·诺格弗格。交完后可继续查看后续任务「好味道」。',
        locationIndex: 0,
      },
    ],
    tips: [
      {
        title: '不是采仙人掌',
        body: '仙人掌只是寻找目标的地貌提示。任务物品来自灌木露水收集者的掉落。',
      },
      {
        title: '打了没有掉怎么办？',
        body: '先核对怪物名字、任务是否已接，以及背包里是否已经有露水腺，再继续寻找目标。资料没有保证掉落次数。',
      },
    ],
    nextQuest: { name: '好味道' },
    ...source(2605),
  },
  {
    id: 1690,
    name: '废土的公正',
    zoneId: 'tanaris',
    level: 43,
    minLevel: 40,
    type: '击杀',
    summary: '加基森往东，两种敌人各 10 个。',
    objective: '击败 10 个废土窃贼和 10 个废土强盗，回加基森复命。',
    keywords: ['废土窃贼', '废土强盗', '比格维兹', '清泉平原', '加基森', '1690'],
    prerequisites: '40 级可接。这是目标为两种敌人各 10 个的第一阶段，同名后续需要另行核对。',
    supplies: '没有需要点击使用的任务道具。',
    locations: [
      {
        name: '沙克斯·比格维兹',
        area: '加基森',
        zoneId: 'tanaris',
        x: 52.5,
        y: 28.5,
        kind: 'start',
      },
      {
        name: '废土强盗、废土窃贼',
        area: '清泉平原一带',
        zoneId: 'tanaris',
        x: 63.7,
        y: 31.7,
        kind: 'target',
      },
    ],
    steps: [
      {
        title: '在加基森找工程师',
        body: '向沙克斯·比格维兹接任务。任务文本也称他为总工程师比格维兹。',
        locationIndex: 0,
      },
      {
        title: '往加基森东面的水井一带走',
        body: '到清泉平原一带，寻找废土强盗和废土窃贼。地图标记是参考区域，目标会在附近活动。',
        locationIndex: 1,
      },
      {
        title: '核对两项击杀数量',
        body: '两种敌人需要分别完成 10 个。看任务日志的独立计数，别只打其中一种。',
        locationIndex: 1,
      },
      {
        title: '返回工程师交任务',
        body: '两项计数都完成后，回加基森找沙克斯·比格维兹交任务。',
        locationIndex: 0,
      },
    ],
    tips: [
      {
        title: '同名任务，目标可能不同',
        body: '这里整理的是任务 ID 1690。如果你的日志要求击败其他敌人，可能已经在后续阶段。',
      },
    ],
    nextQuest: { name: '废土的公正（后续阶段）' },
    ...source(1690),
  },
  {
    id: 992,
    name: '加基森水业公司',
    zoneId: 'tanaris',
    level: 46,
    minLevel: 38,
    type: '使用物品',
    summary: '到水池边，使用背包里的寻水器。',
    objective: '用未使用的寻水器采集流沙岗哨旁水池的水样，送回加基森。',
    keywords: ['水样', '寻水器', '流沙岗哨', '菲兹杜瑟', '采水', '992'],
    prerequisites: '38 级可接，适合已经到塔纳利斯的玩家顺路查看。',
    supplies: '接任务后检查背包：需要「未使用的寻水器」。',
    locations: [
      {
        name: '高级勘探员菲兹杜瑟',
        area: '加基森',
        zoneId: 'tanaris',
        x: 50.2,
        y: 27.5,
        kind: 'start',
      },
      {
        name: '采水地点',
        area: '流沙岗哨旁的水池（坐标待核对）',
        zoneId: 'tanaris',
        kind: 'target',
      },
    ],
    steps: [
      {
        title: '接任务，检查寻水器',
        body: '在加基森找到高级勘探员菲兹杜瑟，接任务后在背包中找到「未使用的寻水器」。',
        locationIndex: 0,
      },
      {
        title: '找到流沙岗哨旁的水池',
        body: '根据游戏内地图前往流沙岗哨，找到旁边的水池。任务文本提醒周围有巨魔看守，先观察敌人。',
        locationIndex: 1,
      },
      {
        title: '在水池处使用寻水器',
        body: '靠近水池，打开背包右键使用寻水器。核对背包是否得到「使用过的寻水器」及任务是否更新。',
        locationIndex: 1,
      },
      {
        title: '把水样交回加基森',
        body: '完成采样后尽快回到菲兹杜瑟处交任务。交付物是使用后的寻水器。',
        locationIndex: 0,
      },
    ],
    tips: [
      {
        title: '只走到水边不会完成',
        body: '这个任务需要主动使用寻水器。若无法使用，先看游戏错误提示，调整在水池附近的位置再试。',
      },
    ],
    nextQuest: { name: '腐化之巢' },
    ...source(992),
  },
  {
    id: 1560,
    name: '图加的任务',
    zoneId: 'tanaris',
    level: 50,
    minLevel: 40,
    type: '护送',
    summary: '把迷路的海龟，带回热砂港南边。',
    objective: '把海龟图加带回妻子托尔塔身边。',
    keywords: ['海龟', '乌龟', '托尔塔', '热砂港', '迷路', '1560'],
    prerequisites: '40 级可接。先找到图加并接下护送任务，再出发。',
    supplies: '建议为途中战斗准备补给，护送过程中留意图加的位置。',
    locations: [
      { name: '图加', area: '塔纳利斯西南部', zoneId: 'tanaris', x: 31.8, y: 74.2, kind: 'start' },
      { name: '托尔塔', area: '热砂港南侧海岸', zoneId: 'tanaris', x: 66.6, y: 25.7, kind: 'end' },
    ],
    steps: [
      {
        title: '在西南部找到图加',
        body: '在参考位置附近寻找迷路的海龟图加，和它对话接任务。它的位置可能会变动。',
        locationIndex: 0,
      },
      {
        title: '带图加往东北方向走',
        body: '目的地是热砂港南侧海岸。边走边确认图加仍跟着你，遇到敌人时留意护送目标。',
        locationIndex: 1,
      },
      {
        title: '找到托尔塔，等待相认',
        body: '带图加靠近托尔塔，观察游戏中的对话和任务状态。确认目标完成后再交任务。',
        locationIndex: 1,
      },
    ],
    tips: [
      {
        title: '终点是托尔塔身边',
        body: '到达热砂港不代表已经完成。继续去港口南侧海岸，寻找另一只海龟托尔塔。',
      },
    ],
    ...source(1560),
  },
  {
    id: 4243,
    name: '找回 A-Me 01',
    zoneId: 'ungoro',
    level: 53,
    minLevel: 48,
    type: '找人',
    summary: '去北边的蘑菇石，找机械猩猩。',
    objective: '在安戈洛环形山找到机械猩猩 A-Me 01。',
    keywords: ['猩猩', '机械猿猴', '蘑菇石', '雷塔维', 'AME', '4243'],
    prerequisites: '48 级可接。本页只整理寻找 A-Me 01 的第一阶段。',
    supplies: '第一阶段目标是找到 A-Me 01；修理或护送后续以游戏内新任务要求为准。',
    locations: [
      {
        name: '卡尔纳·雷塔维',
        area: '安戈洛北部',
        zoneId: 'ungoro',
        x: 46.4,
        y: 13.4,
        kind: 'start',
      },
      { name: 'A-Me 01', area: '蘑菇石猿猴巢穴', zoneId: 'ungoro', x: 67.7, y: 16.8, kind: 'end' },
    ],
    steps: [
      {
        title: '向卡尔纳·雷塔维接任务',
        body: '在安戈洛北部找到卡尔纳·雷塔维，确认任务目标是「找到 A-Me 01」。',
        locationIndex: 0,
      },
      {
        title: '前往东北部的蘑菇石',
        body: '去猿猴聚集的蘑菇石巢穴寻找。参考坐标指向 A-Me 01 所在位置，不等同于洞口入口。',
        locationIndex: 1,
      },
      {
        title: '与 A-Me 01 对话',
        body: '找到机械猩猩后与它对话，完成这一阶段。后续同名任务请重新查看任务目标。',
        locationIndex: 1,
      },
    ],
    tips: [
      {
        title: '在坐标上方，却找不到？',
        body: '地图坐标只表示平面位置。留意猿猴巢穴的入口，进入内部寻找，不要只在地表反复绕圈。',
      },
    ],
    nextQuest: { name: '找回 A-Me 01（后续阶段）' },
    ...source(4243),
  },
  {
    id: 4492,
    name: '走丢了！',
    zoneId: 'ungoro',
    level: 55,
    minLevel: 50,
    type: '找人',
    summary: '带上水壶，到火羽山找林格。',
    objective: '在安戈洛中部的火羽山找到林格。',
    keywords: ['林格', '水壶', '斯普拉格', '火羽山', '4492'],
    prerequisites: '50 级可接。此页是寻找林格阶段，不包含后续护送流程。',
    supplies: '保留接任务得到的「斯普拉格的水壶」。',
    locations: [
      {
        name: '斯普拉格·弗劳克',
        area: '安戈洛北部',
        zoneId: 'ungoro',
        x: 43.6,
        y: 8.5,
        kind: 'start',
      },
      { name: '林格', area: '火羽山', zoneId: 'ungoro', x: 51.9, y: 49.9, kind: 'end' },
    ],
    steps: [
      {
        title: '接任务，带上水壶',
        body: '在北部找到斯普拉格·弗劳克，接下任务并检查背包里的水壶。',
        locationIndex: 0,
      },
      {
        title: '往南，到地图中央的火羽山',
        body: '从北部出发去火羽山，在参考位置附近寻找林格。山体有高低差，需要沿可通行的路寻找。',
        locationIndex: 1,
      },
      {
        title: '与林格交谈',
        body: '找到林格后完成这一步。水壶先保留，若接到后续任务，再按新目标行动。',
        locationIndex: 1,
      },
    ],
    tips: [
      {
        title: '先核对任务阶段',
        body: '本任务要求找到林格。若日志已经让你把他带回去，说明进入了后续阶段。',
      },
    ],
    ...source(4492),
  },
  {
    id: 4502,
    name: '火山的活动',
    zoneId: 'ungoro',
    level: 55,
    minLevel: 49,
    type: '收集',
    summary: '火羽山收集灰烬，交回棘齿城。',
    objective: '从火羽山的元素生物身上取得 9 份安戈洛灰烬。',
    keywords: ['灰烬', '火元素', '火羽山', '棘齿城', '莉芙', '4502'],
    prerequisites: '49 级可接。接任务的人在贫瘠之地的棘齿城，不在安戈洛。',
    supplies: '确认已经接到任务，为 9 份安戈洛灰烬留出背包空间。',
    locations: [
      { name: '莉芙·雷兹菲克斯', area: '贫瘠之地 · 棘齿城（62.5, 38.7）', kind: 'start' },
      { name: '火元素生物', area: '火羽山', zoneId: 'ungoro', x: 49.6, y: 49.0, kind: 'target' },
    ],
    steps: [
      {
        title: '在棘齿城接任务',
        body: '前往贫瘠之地的棘齿城，找到莉芙·雷兹菲克斯。下方地图会随所选地点切换到对应地区。',
        locationIndex: 0,
      },
      {
        title: '到安戈洛中央的火羽山',
        body: '前往火羽山，寻找任务对应的火元素，例如有生烈焰、灼热元素。',
        locationIndex: 1,
      },
      {
        title: '收集 9 份安戈洛灰烬',
        body: '击败目标后拾取战利品，检查任务日志的灰烬数量。',
        locationIndex: 1,
      },
      {
        title: '回棘齿城交付',
        body: '收集完后返回莉芙·雷兹菲克斯处。交任务地点和收集地点不在同一张地图。',
        locationIndex: 0,
      },
    ],
    tips: [
      { title: '别在安戈洛找交任务的人', body: '这是一条跨地图任务，最终要回贫瘠之地的棘齿城。' },
    ],
    ...source(4502),
  },
  {
    id: 974,
    name: '究根问底',
    zoneId: 'ungoro',
    level: 55,
    minLevel: 51,
    type: '使用物品',
    summary: '在火羽山使用温度计，寻找最热点。',
    objective: '用克拉兰克的温度计，找到火羽山温度最高的地方。',
    keywords: ['温度计', '测温', '克拉兰克', '火羽山', '葛拉卡温泉', '974'],
    prerequisites: '51 级可接，向葛拉卡温泉附近的克拉兰克接取。',
    supplies: '背包中需要「克拉兰克的温度计」。',
    locations: [
      { name: '克拉兰克', area: '葛拉卡温泉', zoneId: 'ungoro', x: 30.9, y: 50.4, kind: 'start' },
      {
        name: '测温参考区域',
        area: '火羽山（需在附近尝试）',
        zoneId: 'ungoro',
        x: 45.5,
        y: 48.5,
        kind: 'target',
      },
    ],
    steps: [
      {
        title: '找克拉兰克拿温度计',
        body: '在安戈洛西侧的葛拉卡温泉附近接任务，确认温度计已在背包中。',
        locationIndex: 0,
      },
      {
        title: '到火羽山寻找炎热位置',
        body: '前往地图中央的火山。地图给出的只是测温区域参考，不保证站在标记上就能完成。',
        locationIndex: 1,
      },
      {
        title: '右键温度计，换位置继续测量',
        body: '在看起来炎热的地方使用温度计，按游戏反馈调整位置，直到日志中的寻找最热点目标完成。',
        locationIndex: 1,
      },
      {
        title: '带温度计回去交任务',
        body: '任务要求中包含温度计，完成后不要丢弃，返回克拉兰克交付。',
        locationIndex: 0,
      },
    ],
    tips: [
      {
        title: '地图标记不是唯一测量点',
        body: '原任务要求不断尝试。若未完成，先确认已经使用物品，再结合游戏反馈换位置。',
      },
    ],
    nextQuest: { name: '新的泉水' },
    ...source(974),
  },
  {
    id: 8460,
    name: '木喉熊怪盟友',
    zoneId: 'felwood',
    level: 48,
    minLevel: 45,
    type: '击杀',
    summary: '去南部死木村，认清三种目标。',
    objective: '击败死木战士、死木探路者和死木园丁，各 6 个。',
    keywords: ['木喉要塞', '熊怪', '格拉兹', '死木村', '死木探险者', '8460'],
    prerequisites: '45 级可接，找费伍德南部的格拉兹。',
    supplies: '不需要使用任务道具，留意三项独立击杀计数。',
    locations: [
      {
        name: '格拉兹',
        area: '费伍德森林南部',
        zoneId: 'felwood',
        x: 50.9,
        y: 85.0,
        kind: 'start',
      },
      { name: '死木熊怪', area: '死木村', zoneId: 'felwood', x: 48.0, y: 91.0, kind: 'target' },
    ],
    steps: [
      {
        title: '向格拉兹接任务',
        body: '在费伍德森林南部找到格拉兹，接下证明自己是盟友的任务。',
        locationIndex: 0,
      },
      {
        title: '去南面的死木村',
        body: '寻找死木战士、死木园丁以及任务对应的探路者。目标集中在村庄附近。',
        locationIndex: 1,
      },
      {
        title: '三种目标各完成 6 个',
        body: '任务文本写「死木探路者」，社区目标表写「死木探险者」。以游戏内日志及击杀计数实际变化为准。',
        locationIndex: 1,
      },
      { title: '回到格拉兹处', body: '三项全部完成后，回格拉兹处交任务。', locationIndex: 0 },
    ],
    tips: [
      {
        title: '别把木喉熊怪当成目标',
        body: '任务要清理的是死木部族。动手前看名字，别因为都是熊怪就认错目标。',
      },
    ],
    ...source(8460),
  },
  {
    id: 5156,
    name: '验证腐蚀',
    zoneId: 'felwood',
    level: 54,
    minLevel: 48,
    type: '探索',
    summary: '击败元素之外，还要完成探索。',
    objective: '击败 2 个热能野兽、2 个热能恐兽，并探索碎痕谷。',
    keywords: ['碎痕谷', '热能野兽', '热能恐兽', '塔诺恩', '红羽', '5156'],
    prerequisites: '48 级可接，向翡翠圣地的塔诺恩·红羽接取。',
    supplies: '任务包含击杀和探索两类目标，出发前在日志里分别查看。',
    locations: [
      { name: '塔诺恩·红羽', area: '翡翠圣地', zoneId: 'felwood', x: 50.9, y: 81.6, kind: 'start' },
      {
        name: '热能元素与污染凹坑',
        area: '碎痕谷',
        zoneId: 'felwood',
        x: 42.5,
        y: 40.3,
        kind: 'target',
      },
    ],
    steps: [
      { title: '在翡翠圣地接任务', body: '找到塔诺恩·红羽，接下「验证腐蚀」。', locationIndex: 0 },
      {
        title: '沿大路向北，寻找碎痕谷',
        body: '根据地图进入碎痕谷，注意巡逻的地狱火和周围敌人。',
        locationIndex: 1,
      },
      {
        title: '完成击杀，并查看谷内凹坑',
        body: '热能野兽和热能恐兽各击败 2 个，然后核对探索目标是否完成；还没完成就继续查看谷内被污染的水坑。',
        locationIndex: 1,
      },
      {
        title: '确认全部目标，再回翡翠圣地',
        body: '不能只看击杀数字。日志显示整个任务完成后，再回塔诺恩·红羽处交付。',
        locationIndex: 0,
      },
    ],
    tips: [
      {
        title: '怪打够了，任务仍然没完成？',
        body: '检查探索碎痕谷的目标。击杀完成和探索完成是两回事。',
      },
    ],
    ...source(5156),
  },
  {
    id: 6603,
    name: '冬泉谷的麻烦！',
    zoneId: 'winterspring',
    level: 56,
    minLevel: 52,
    type: '找人',
    summary: '从永望镇出发，去温泉找多诺瓦。',
    objective: '找到冬泉谷温泉附近的多诺瓦·雪山。',
    keywords: ['多诺瓦', '雪山', '温泉', '麦吉', '永望镇', '6603'],
    prerequisites: '52 级可接，起点 NPC 在永望镇。',
    supplies: '这一阶段只需要找到人并对话。',
    locations: [
      {
        name: '麦吉·贝比罗克',
        area: '永望镇',
        zoneId: 'winterspring',
        x: 60.7,
        y: 38.2,
        kind: 'start',
      },
      {
        name: '多诺瓦·雪山',
        area: '冰火温泉附近',
        zoneId: 'winterspring',
        x: 31.3,
        y: 45.2,
        kind: 'end',
      },
    ],
    steps: [
      {
        title: '在永望镇接任务',
        body: '向麦吉·贝比罗克接下「冬泉谷的麻烦！」。',
        locationIndex: 0,
      },
      {
        title: '向西走，去温泉附近',
        body: '根据地图前往冰火温泉附近，寻找多诺瓦·雪山。',
        locationIndex: 1,
      },
      {
        title: '与多诺瓦交谈',
        body: '完成找人任务后，可以继续接取「冬泉熊怪的威胁」。',
        locationIndex: 1,
      },
    ],
    tips: [
      {
        title: '这一阶段不用先打熊怪',
        body: '任务目标是找到多诺瓦。熊怪的击杀要求属于下一条任务。',
      },
    ],
    nextQuest: { name: '冬泉熊怪的威胁', id: 5082 },
    ...source(6603),
  },
  {
    id: 5082,
    name: '冬泉熊怪的威胁',
    zoneId: 'winterspring',
    level: 56,
    minLevel: 52,
    type: '击杀',
    summary: '三种冬泉熊怪，各击败 8 个。',
    objective: '击败冬泉探路者、冬泉巢穴守卫和冬泉图腾师，各 8 个。',
    keywords: ['冬泉探路者', '巢穴守卫', '图腾师', '多诺瓦', '熊怪', '5082'],
    prerequisites: '52 级可接，社区数据列出的前置为「冬泉谷的麻烦！」。',
    supplies: '在日志中同时跟踪三种目标，不要只打一种熊怪。',
    locations: [
      {
        name: '多诺瓦·雪山',
        area: '冰火温泉附近',
        zoneId: 'winterspring',
        x: 31.3,
        y: 45.2,
        kind: 'start',
      },
      {
        name: '冬泉探路者',
        area: '冰火温泉参考区域',
        zoneId: 'winterspring',
        x: 32.3,
        y: 36.3,
        kind: 'target',
      },
      {
        name: '冬泉巢穴守卫',
        area: '寒水村参考区域',
        zoneId: 'winterspring',
        x: 67.1,
        y: 35.1,
        kind: 'target',
      },
      {
        name: '冬泉图腾师',
        area: '木喉岗哨参考区域',
        zoneId: 'winterspring',
        x: 40.0,
        y: 43.6,
        kind: 'target',
      },
    ],
    steps: [
      {
        title: '向多诺瓦接任务',
        body: '先完成找人的前置任务，再向多诺瓦·雪山接取这一条。',
        locationIndex: 0,
      },
      {
        title: '分别寻找三种冬泉熊怪',
        body: '查看地图参考点和游戏内追踪。社区资料为每种目标列出了多个活动区域，地图这里只展示其中一处。',
        locationIndex: 1,
      },
      {
        title: '核对每种目标都达到 8 个',
        body: '冬泉探路者、冬泉巢穴守卫、冬泉图腾师各 8 个，击杀相近名字的其他熊怪不一定计数。',
        locationIndex: 2,
      },
      {
        title: '返回多诺瓦处交任务',
        body: '三项计数都满足后返回多诺瓦。地图标记仅供找人和目标定位，没有规划实际行走路线。',
        locationIndex: 0,
      },
    ],
    tips: [
      {
        title: '目标区域可能不止一处',
        body: '先用游戏内追踪核对附近目标。标记来自社区坐标，若实机位置不同，以游戏为准。',
      },
    ],
    ...source(5082),
  },
];

export const catalogMetadata = snapshot.metadata;
export const zones: Zone[] = [
  ...curatedZones,
  ...snapshot.zones.filter((zone) => !curatedZones.some((curated) => curated.id === zone.id)),
];
const curatedById = new Map(curatedQuests.map((quest) => [quest.id, quest]));
export const quests: Quest[] = (snapshot.quests as CatalogRecord[])
  .map((record): Quest => {
    const reference = buildQuest(record, catalogMetadata.importedAt);
    const addition = guideAdditions[record.id];
    if (addition) {
      const { keepLocationKinds, ...guide } = addition;
      return {
        ...reference,
        ...guide,
        contentKind: 'curated',
        locations: keepLocationKinds
          ? reference.locations.filter((location) => keepLocationKinds.includes(location.kind))
          : reference.locations,
      };
    }
    const curated = curatedById.get(record.id);
    if (!curated) return reference;
    // 保留原有步骤序号，已有勾选不会因补充数据而错位。
    return {
      ...reference,
      ...curated,
      contentKind: 'curated',
      locations: curated.locations.map((location) => {
        if (location.zoneId || location.kind !== 'start') return location;
        return (
          record.locations.find(
            (candidate) => candidate.kind === location.kind && candidate.name === location.name,
          ) ?? location
        );
      }),
      restrictions: reference.restrictions,
      relations: reference.relations,
    };
  })
  .sort((a, b) => {
    const first = curatedQuests.findIndex((quest) => quest.id === a.id);
    const second = curatedQuests.findIndex((quest) => quest.id === b.id);
    if (first >= 0 || second >= 0)
      return (first < 0 ? Infinity : first) - (second < 0 ? Infinity : second);
    return (a.level ?? Infinity) - (b.level ?? Infinity) || a.id - b.id;
  });

export const questById = new Map(quests.map((quest) => [quest.id, quest]));
export const zoneById = new Map(zones.map((zone) => [zone.id, zone]));
export const guideCounts = {
  curated: quests.filter((quest) => quest.contentKind === 'curated').length,
  reference: quests.filter((quest) => quest.contentKind === 'reference').length,
  incomplete: quests.filter((quest) => quest.contentKind === 'incomplete').length,
};
