import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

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
  await expect(page.locator('.quest-row')).toHaveCount(4);
  await page.getByLabel('我的等级', { exact: true }).selectOption('40');
  await expect(page.locator('.quest-row')).toHaveCount(3);
  await page.getByRole('searchbox', { name: '搜索任务、NPC 或物品' }).fill('不存在的任务');
  await expect(page.getByRole('heading', { name: '这次还没找到对应任务' })).toBeVisible();
  await page.getByRole('button', { name: '清除筛选', exact: true }).click();
  await expect(page.locator('.quest-row')).toHaveCount(12);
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
  await expect(page.locator('.location-info')).toContainText('地点在另一张地图');
  await expect(page.locator('.map-panel > .map-canvas .map-marker')).toHaveCount(1);
  await page.goto('/#quest/6603');
  await page.getByRole('button', { name: '看下一条攻略' }).click();
  await expect(page).toHaveURL(/#quest\/5082$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('冬泉熊怪的威胁');
  await page.goto('/#quest/999999');
  await expect(page.getByText('这条攻略还没有收录，下面可以搜索现有任务。')).toBeVisible();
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
});
