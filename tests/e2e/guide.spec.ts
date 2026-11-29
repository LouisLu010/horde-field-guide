import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { quests, catalogMetadata, guideCounts } from '../../src/data/quests.ts';

const tanarisCount = quests.filter((quest) => quest.zoneId === 'tanaris' && quest.scope).length;
const tanarisAt40Count = quests.filter(
  (quest) =>
    quest.zoneId === 'tanaris' &&
    quest.scope &&
    quest.minLevel !== null &&
    quest.minLevel > 0 &&
    quest.minLevel <= 40,
).length;

test('searches by item and preserves step progress, bookmark and note after reload', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await expect(page).toHaveTitle('部落旅途 · 下一步，在这里');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('任务卡住了？下一步，在这里。');
  await page.getByRole('searchbox', { name: '搜索任务、NPC 或物品' }).fill('露水腺');
  await expect(page.locator('.quest-row')).toHaveCount(1);
  await page.getByRole('button', { name: '查看口渴的地精攻略' }).click();
  await expect(page).toHaveURL(/#quest\/2605$/);
  await expect(page).toHaveTitle('口渴的地精攻略 · 部落旅途');
  await page.getByRole('checkbox', { name: '完成第 1 步：在加基森接任务' }).check();
  await page.getByRole('button', { name: '收藏任务', exact: true }).click();
  await page.getByRole('textbox', { name: '任务便签' }).fill('明天去灌木谷找露水腺');
  await page.reload();
  await expect(page.getByRole('checkbox', { name: '完成第 1 步：在加基森接任务' })).toBeChecked();
  await expect(page.getByRole('button', { name: '已收藏', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByRole('textbox', { name: '任务便签' })).toHaveValue('明天去灌木谷找露水腺');
  await page.getByRole('button', { name: '我的旅途', exact: true }).click();
  await expect(page.locator('.quest-row')).toHaveCount(1);
  await expect(page.getByRole('button', { name: '查看口渴的地精攻略' })).toBeVisible();
  await expect(page.getByText('接着上次的冒险')).toBeVisible();
  expect(errors).toEqual([]);
});

test('filters by map and level, handles missing tasks and resets the query', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '塔纳利斯', exact: true }).click();
  await expect(page.locator('.quest-row')).toHaveCount(Math.min(30, tanarisCount));
  await expect(page.locator('.filter-bar')).toContainText(`找到 ${tanarisCount} 条任务`);
  await page.getByLabel('我的等级', { exact: true }).selectOption('40');
  await expect(page.locator('.quest-row')).toHaveCount(Math.min(30, tanarisAt40Count));
  await page.getByRole('searchbox', { name: '搜索任务、NPC 或物品' }).fill('不存在的任务');
  await expect(page.getByRole('heading', { name: '这次还没找到对应任务' })).toBeVisible();
  await page.getByRole('button', { name: '清除筛选', exact: true }).click();
  await expect(page.locator('.quest-row')).toHaveCount(30);
  await expect(page.locator('.filter-bar')).toContainText(
    `找到 ${catalogMetadata.counts.leveling} 条任务`,
  );
  await expect(page.getByRole('searchbox', { name: '搜索任务、NPC 或物品' })).toHaveValue('');
});

test('switches map markers and opens an accessible enlarged map', async ({ page }) => {
  await page.goto('/#quest/2605');
  await page.locator('.map-location-tabs').getByRole('button', { name: '目标' }).click();
  await expect(page.locator('.location-info')).toContainText('灌木露水收集者');
  await expect(page.locator('.location-info')).toContainText('29.3, 66.0');
  await page.getByRole('button', { name: '放大地图', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: '地点 1：马林·诺格弗格' }).click();
  await expect(page.locator('.dialog-caption')).toContainText('51.8, 28.7');
  await page.getByRole('button', { name: '关闭大地图', exact: true }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(page.locator('.location-info')).toContainText('马林·诺格弗格');
});

test('completes a quest, undoes one step and supports journal status filters', async ({ page }) => {
  await page.goto('/#quest/2605');
  for (const checkbox of await page.getByRole('checkbox').all()) await checkbox.check();
  await expect(page.getByText('这段旅途，完成了。')).toBeVisible();
  await page.getByRole('button', { name: '我的旅途', exact: true }).click();
  await page.getByLabel('任务状态', { exact: true }).selectOption('done');
  await expect(page.locator('.quest-row')).toHaveCount(1);
  await page.getByRole('button', { name: '查看口渴的地精攻略' }).click();
  await page.getByRole('checkbox').first().uncheck();
  await expect(page.getByText('这段旅途，完成了。')).not.toBeVisible();
  await page.getByRole('button', { name: '我的旅途', exact: true }).click();
  await page.getByLabel('任务状态', { exact: true }).selectOption('active');
  await expect(page.locator('.quest-row')).toHaveCount(1);
});

test('loads deep links, missing coordinates and cross-zone hand-ins honestly', async ({ page }) => {
  await page.goto('/#quest/992');
  await page.locator('.map-location-tabs').getByRole('button', { name: '目标' }).click();
  await expect(page.locator('.location-info')).toContainText('暂无核实坐标');
  await expect(page.getByRole('button', { name: /复制坐标/ })).toHaveCount(0);
  await page.goto('/#quest/4502');
  await expect(page.locator('#map-heading')).toContainText('贫瘠之地');
  await expect(page.locator('.location-info')).toContainText('棘齿城');
  await page.locator('.map-location-tabs').getByRole('button', { name: '目标' }).click();
  await expect(page.locator('#map-heading')).toContainText('安戈洛环形山');
  await expect(page.locator('.map-panel > .map-canvas .map-marker')).toHaveCount(1);
  await page.goto('/#quest/6603');
  await page
    .locator('.quest-relations')
    .getByRole('button', { name: /冬泉熊怪的威胁/ })
    .click();
  await expect(page).toHaveURL(/#quest\/5082$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('冬泉熊怪的威胁');
  await page.goto('/#quest/999999');
  await expect(page.getByText('这条攻略还没有收录，下面可以搜索现有任务。')).toBeVisible();
});

test('paginates a full catalog and resets pagination when searching or filtering', async ({
  page,
}) => {
  await page.goto('/');
  const first = await page.locator('.quest-row h3').first().textContent();
  await page.getByRole('button', { name: '下一页', exact: true }).click();
  await expect(page.locator('.pagination')).toContainText('第 2 /');
  expect(await page.locator('.quest-row h3').first().textContent()).not.toBe(first);
  await page.getByRole('searchbox', { name: '搜索任务、NPC 或物品' }).fill('4245');
  await expect(page.locator('.quest-row')).toHaveCount(1);
  await expect(page.locator('.quest-row')).toContainText('#4245');
  await page.getByRole('searchbox', { name: '搜索任务、NPC 或物品' }).fill('');
  await expect(page.locator('.pagination')).toContainText('第 1 /');
  await page.getByLabel('攻略内容', { exact: true }).selectOption('curated');
  await expect(page.locator('.quest-row')).toHaveCount(guideCounts.curated);
  await page.getByLabel('攻略内容', { exact: true }).selectOption('new');
  await expect(page.locator('.filter-bar')).toContainText(
    `找到 ${catalogMetadata.counts.levelingNew} 条任务`,
  );
  await page.getByLabel('任务等级范围', { exact: true }).selectOption('all');
  await expect(page.locator('.filter-bar')).toContainText(
    `找到 ${catalogMetadata.counts.newQuests} 条任务`,
  );
});

test('finds an added region and follows every stage of the A-Me chain with saved progress', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByLabel('所有地区', { exact: true }).selectOption('map-1425');
  await page.getByRole('searchbox', { name: '搜索任务、NPC 或物品' }).fill('7815');
  await page.getByRole('button', { name: /查看钳嘴龟！攻略/ }).click();
  await expect(page.locator('.content-notice')).toContainText('资料步骤');
  await expect(page.locator('.detail-objective')).toContainText('海水钳嘴龟');
  await expect(page.locator('#map-heading')).toContainText('辛特兰');
  await page.goto('/#quest/4243');
  await page.locator('.quest-relations').getByRole('button', { name: /#4244/ }).click();
  await expect(page).toHaveURL(/#quest\/4244$/);
  await expect(page.locator('.detail-objective')).toContainText('秘银外壳');
  await page.getByRole('checkbox').first().check();
  await page.getByRole('button', { name: '收藏任务', exact: true }).click();
  await page.reload();
  await expect(page.getByRole('checkbox').first()).toBeChecked();
  await expect(page.getByRole('button', { name: '已收藏', exact: true })).toBeVisible();
  await page.locator('.quest-relations').getByRole('button', { name: /#4245/ }).click();
  await expect(page).toHaveURL(/#quest\/4245$/);
  await expect(page.locator('.detail-objective')).toContainText('卡尔纳·雷塔维');
  await page.locator('.quest-relations').getByRole('button', { name: /#4244/ }).click();
  await expect(page.getByRole('checkbox').first()).toBeChecked();
});

test('explains incomplete/new data and keeps unmapped quests usable', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/#quest/82060');
  await expect(page.locator('.content-notice')).toContainText('资料待补充');
  await expect(page.locator('.detail-objective')).toContainText('暂未提供');
  await expect(page.locator('.location-info')).toContainText('暂无核实坐标');
  await expect(page.getByRole('button', { name: /复制坐标/ })).toHaveCount(0);
  await page.goto('/#quest/87451');
  await expect(page.locator('.content-notice')).toContainText('新增');
  await expect(page.locator('.quest-steps')).toContainText('雕纹石饰品');
  await page.getByRole('checkbox').first().check();
  const unmapped = quests.find(
    (quest) =>
      quest.zoneId.startsWith('area-') && !quest.locations.some((location) => location.zoneId),
  )!;
  await page.goto(`/#quest/${unmapped.id}`);
  await expect(page.locator('.map-panel > .map-unavailable')).toBeVisible();
  await expect(page.getByRole('button', { name: '放大地图', exact: true })).toBeDisabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  expect(errors).toEqual([]);
});

test('large text persists and the page fits the viewport with loaded images', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '大字模式' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: '大字模式' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.locator('.app')).toHaveClass('app large-text');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.getByRole('button', { name: '查看口渴的地精攻略' }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  const image = page.locator('.map-panel > .map-canvas img');
  await expect(image).toBeVisible();
  await expect
    .poll(() =>
      image.evaluate((element: HTMLImageElement) => element.complete && element.naturalWidth > 0),
    )
    .toBe(true);
});

test('blocked storage is explained without breaking task steps', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('Storage disabled');
      },
    });
  });
  await page.goto('/#quest/2605');
  await expect(
    page.getByText('这个浏览器暂时无法保存进度，仍可查看攻略；关闭页面后，勾选和便签可能丢失。'),
  ).toBeVisible();
  await page.getByRole('checkbox').first().check();
  await expect(page.getByRole('checkbox').first()).toBeChecked();
});

test('home and task detail pass accessibility checks, and skip navigation preserves the task', async ({
  page,
}) => {
  await page.goto('/');
  let report = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(report.violations).toEqual([]);
  await page.goto('/#quest/2605');
  await page.getByRole('checkbox').first().check();
  report = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(report.violations).toEqual([]);
  await page.getByRole('link', { name: '跳到正文' }).focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#quest\/2605$/);
  await expect(page.locator('#main-content')).toBeFocused();
});

test('copying a location puts the correct map and coordinates on the clipboard', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/#quest/2605');
  await page.getByRole('button', { name: '复制坐标 51.8, 28.7' }).click();
  await expect(page.getByText('坐标已复制')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('塔纳利斯 51.8, 28.7');
  await page.goto('/#quest/4502');
  await page.getByRole('button', { name: '复制坐标 62.5, 38.7' }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('贫瘠之地 62.5, 38.7');
});
