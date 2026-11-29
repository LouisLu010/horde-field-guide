import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Check,
  ChevronRight,
  Compass,
  MapPin,
  Search,
  SearchX,
  Shield,
  X,
} from 'lucide-react';
import { useRef } from 'react';
import { catalogMetadata, guideCounts, quests, zones, zoneById } from '../data/quests.ts';
import { filterQuests, paginateQuests, questProgress } from '../lib/quest-utils.ts';
import type { Journal, Quest, QuestFilters } from '../types.ts';

const zoneCounts = new Map<string, number>();
for (const quest of quests) zoneCounts.set(quest.zoneId, (zoneCounts.get(quest.zoneId) ?? 0) + 1);
const browseZones = zones.filter((zone) => zoneCounts.has(zone.id));
const categories = [...new Set(quests.map((quest) => quest.category).filter(Boolean))].sort();

interface QuestListProps {
  filters: QuestFilters;
  onFilters: (filters: QuestFilters) => void;
  journal: Journal;
  onQuest: (quest: Quest) => void;
  onBookmark: (questId: number) => void;
}

export function QuestList({ filters, onFilters, journal, onQuest, onBookmark }: QuestListProps) {
  const searchRef = useRef<HTMLInputElement>(null);
  const items = filterQuests(quests, filters, journal);
  const pagination = paginateQuests(items, filters.page);
  const lastQuest = quests.find((quest) => quest.id === journal.lastQuestId);
  const isJournal = filters.view === 'journal';
  const clearFilters = () =>
    onFilters({
      ...filters,
      query: '',
      zoneId: 'all',
      playerLevel: null,
      status: 'all',
      scope: 'leveling',
      content: 'all',
      category: 'all',
      page: 1,
    });
  const showResults = () =>
    document.getElementById('quest-list-heading')?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
      block: 'start',
    });

  return (
    <main id="main-content" className="page-width">
      {!isJournal ? (
        <section className="hero">
          <div className="hero-copy">
            <h1>
              任务卡住了？
              <br />
              <span>下一步，在这里。</span>
            </h1>
            <p>
              你负责冒险，这里帮你找到路。
              <br />
              搜任务名、NPC，或记得的一件任务物品。
            </p>
            <form
              className="search-form"
              role="search"
              onSubmit={(event) => {
                event.preventDefault();
                showResults();
              }}
            >
              <Search size={21} aria-hidden="true" />
              <label className="sr-only" htmlFor="quest-search">
                搜索任务、NPC 或物品
              </label>
              <input
                ref={searchRef}
                id="quest-search"
                type="search"
                value={filters.query}
                onChange={(event) => onFilters({ ...filters, query: event.target.value })}
                placeholder="试试“口渴的地精”或“露水腺”"
                autoComplete="off"
              />
              <button type="submit" aria-label="查找任务攻略">
                找攻略
                <ArrowRight size={17} />
              </button>
            </form>
            <div className="search-examples">
              <span>不知道任务名？试试</span>
              {['露水腺', '水样', '机械猩猩'].map((query) => (
                <button
                  key={query}
                  onClick={() => {
                    onFilters({ ...filters, query, zoneId: 'all', status: 'all' });
                    searchRef.current?.focus();
                  }}
                >
                  {query}
                  <span>↗</span>
                </button>
              ))}
            </div>
          </div>
          <div className="hero-art">
            <img
              src={`${import.meta.env.BASE_URL}journey.jpg`}
              width="1280"
              height="720"
              alt="魔兽世界无限官方截图：绿树环绕的林间小屋"
              fetchPriority="high"
            />
            <div className="hero-art-caption">
              <span className="caption-line" />
              <p>
                路可以慢慢走，
                <br />
                <strong>冒险不必一个人。</strong>
              </p>
            </div>
            <span className="hero-photo-credit">© Blizzard Entertainment</span>
            <div className="travel-stamp" aria-label="部落，40 至 60 级">
              <Compass size={25} strokeWidth={1.1} />
              <span>部落旅途</span>
              <strong>40—60</strong>
              <span>慢慢走 · 总会到</span>
            </div>
          </div>
        </section>
      ) : (
        <section className="journal-intro">
          <div className="journal-icon">
            <Bookmark size={28} />
          </div>
          <div>
            <h1>你的旅途，有迹可循。</h1>
            <p>收藏的任务、做过的步骤，还有留给明天的便签。</p>
          </div>
        </section>
      )}

      {lastQuest ? (
        <button className="resume-strip" onClick={() => onQuest(lastQuest)}>
          <span className="resume-icon">
            <Compass size={21} />
          </span>
          <span>
            <small>接着上次的冒险</small>
            <strong>
              {lastQuest.name}
              <span>
                {' '}
                · {questProgress(lastQuest, journal).completed}/{lastQuest.steps.length} 步
              </span>
            </strong>
          </span>
          <ArrowRight size={20} />
        </button>
      ) : null}

      <div className="content-layout">
        <section className="quest-browser" aria-labelledby="quest-list-heading">
          <div className="list-heading">
            <div>
              <h2 id="quest-list-heading">
                {isJournal ? '我的任务手册' : '从这一条任务出发'}
                <span className="heading-dot" />
              </h2>
              <p>
                {isJournal
                  ? '一条一条做，下一次打开接着来。'
                  : '找接取人、查任务目标，也能顺着前置和后续继续找。'}
              </p>
            </div>
            <span className="total-count">{quests.length.toLocaleString()} 条已收录</span>
          </div>
          {!isJournal ? (
            <details className="coverage-note">
              <summary>
                收录范围：40～60 级相关 {catalogMetadata.counts.leveling.toLocaleString()} 条 ·
                查看内容完整度
              </summary>
              <p>
                共 {quests.length.toLocaleString()}{' '}
                条部落或未限定联盟的任务，包含低等级前置。人工详细攻略 {guideCounts.curated}{' '}
                篇，资料步骤 {guideCounts.reference.toLocaleString()} 条，资料待补充{' '}
                {guideCounts.incomplete.toLocaleString()} 条。
              </p>
              <p>
                “资料步骤”按任务目标与地点自动整理；“待补充”缺少目标、接取或交付信息。未标阵营不保证你的角色可接，职业、种族、声望等条件请看详情。
              </p>
              <p>
                范围来自 {catalogMetadata.importedAt} 的公开资料，任务等级或最低接取等级为 40～60
                即计入。Polestar
                的较旧版本补充了部分接交任务人与地点，详情中单独说明。资料未公开、加密或尚未确认开放的任务，无法保证覆盖；新增标签沿用来源标记。
              </p>
            </details>
          ) : null}
          {isJournal ? (
            <form
              className="journal-search"
              role="search"
              onSubmit={(event) => event.preventDefault()}
            >
              <Search size={18} />
              <label className="sr-only" htmlFor="journal-search">
                搜索我的任务
              </label>
              <input
                id="journal-search"
                type="search"
                value={filters.query}
                onChange={(event) => onFilters({ ...filters, query: event.target.value })}
                placeholder="在我的任务里找一找"
              />
            </form>
          ) : null}
          <div className="zone-filter" role="group" aria-label="按地图筛选">
            <button
              className={filters.zoneId === 'all' ? 'selected' : ''}
              aria-pressed={filters.zoneId === 'all'}
              onClick={() => onFilters({ ...filters, zoneId: 'all' })}
            >
              全部地图
            </button>
            {browseZones.slice(0, 4).map((zone) => (
              <button
                key={zone.id}
                className={filters.zoneId === zone.id ? 'selected' : ''}
                aria-pressed={filters.zoneId === zone.id}
                onClick={() => onFilters({ ...filters, zoneId: zone.id })}
              >
                {zone.shortName}
              </button>
            ))}
          </div>
          <div className="catalog-filters">
            <label>
              地区
              <select
                aria-label="所有地区"
                value={filters.zoneId}
                onChange={(event) => onFilters({ ...filters, zoneId: event.target.value })}
              >
                <option value="all">全部地区</option>
                {browseZones.map((zone) => (
                  <option key={zone.id} value={zone.id}>
                    {zone.name}（{zoneCounts.get(zone.id)}）
                  </option>
                ))}
              </select>
            </label>
            {!isJournal ? (
              <label>
                范围
                <select
                  aria-label="任务等级范围"
                  value={filters.scope ?? 'leveling'}
                  onChange={(event) =>
                    onFilters({ ...filters, scope: event.target.value as QuestFilters['scope'] })
                  }
                >
                  <option value="leveling">40～60 级相关</option>
                  <option value="all">全等级（含前置）</option>
                </select>
              </label>
            ) : null}
            <label>
              内容
              <select
                aria-label="攻略内容"
                value={filters.content ?? 'all'}
                onChange={(event) =>
                  onFilters({ ...filters, content: event.target.value as QuestFilters['content'] })
                }
              >
                <option value="all">全部内容</option>
                <option value="curated">人工详细攻略</option>
                <option value="reference">资料步骤</option>
                <option value="incomplete">资料待补充</option>
                <option value="new">无限服新增标记</option>
              </select>
            </label>
            <label>
              分类
              <select
                aria-label="任务分类"
                value={filters.category ?? 'all'}
                onChange={(event) => onFilters({ ...filters, category: event.target.value })}
              >
                <option value="all">全部分类</option>
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="filter-bar">
            <p role="status" aria-live="polite">
              {filters.query ? `“${filters.query}” · ` : ''}找到 <strong>{items.length}</strong>{' '}
              条任务
            </p>
            <div className="filter-controls">
              {isJournal ? (
                <label>
                  状态
                  <select
                    aria-label="任务状态"
                    value={filters.status}
                    onChange={(event) =>
                      onFilters({
                        ...filters,
                        status: event.target.value as QuestFilters['status'],
                      })
                    }
                  >
                    <option value="all">全部</option>
                    <option value="active">进行中</option>
                    <option value="done">已完成</option>
                  </select>
                </label>
              ) : null}
              <label>
                我的等级
                <select
                  aria-label="我的等级"
                  value={filters.playerLevel ?? ''}
                  onChange={(event) =>
                    onFilters({
                      ...filters,
                      playerLevel: event.target.value ? Number(event.target.value) : null,
                    })
                  }
                >
                  <option value="">不限</option>
                  {Array.from({ length: 21 }, (_, i) => i + 40).map((level) => (
                    <option key={level} value={level}>
                      {level} 级
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
          {filters.playerLevel !== null ? (
            <div className="filter-explanation">
              显示最低等级不超过 {filters.playerLevel}{' '}
              的任务；等级未知的暂不显示，前置条件请查看详情。
              <button
                aria-label="清除等级筛选"
                onClick={() => onFilters({ ...filters, playerLevel: null })}
              >
                <X size={14} />
              </button>
            </div>
          ) : null}
          <div className="quest-list">
            {pagination.items.map((quest) => (
              <QuestRow
                key={quest.id}
                quest={quest}
                journal={journal}
                onOpen={() => onQuest(quest)}
                onBookmark={() => onBookmark(quest.id)}
              />
            ))}
            {!items.length ? (
              <div className="empty-state">
                <SearchX size={37} strokeWidth={1.3} />
                <h3>
                  {isJournal &&
                  !filters.query &&
                  filters.zoneId === 'all' &&
                  filters.status === 'all'
                    ? '你的下一段旅途，还在等你。'
                    : '这次还没找到对应任务'}
                </h3>
                <p>
                  {isJournal
                    ? '收藏一条任务，或勾选做过的步骤，它就会出现在这里。'
                    : '可清除筛选，或切换到“全等级”查找前置任务。也可以换任务 ID、NPC 或物品名搜索。'}
                </p>
                <div>
                  <button className="secondary-button" onClick={clearFilters}>
                    清除筛选
                  </button>
                  {isJournal ? (
                    <button
                      className="primary-button"
                      onClick={() =>
                        onFilters({
                          query: '',
                          zoneId: 'all',
                          playerLevel: null,
                          view: 'all',
                          status: 'all',
                        })
                      }
                    >
                      去找一条任务
                      <ArrowRight size={16} />
                    </button>
                  ) : (
                    <a
                      className="primary-button"
                      href="https://wuxianwow.com/"
                      target="_blank"
                      rel="noreferrer"
                    >
                      去无限百科
                      <ArrowRight size={16} />
                    </a>
                  )}
                </div>
              </div>
            ) : null}
          </div>
          {pagination.pages > 1 ? (
            <nav className="pagination" aria-label="任务分页">
              <button
                className="secondary-button"
                disabled={pagination.page === 1}
                onClick={() => {
                  onFilters({ ...filters, page: pagination.page - 1 });
                  showResults();
                }}
              >
                上一页
              </button>
              <span>
                第 {pagination.page} / {pagination.pages} 页
              </span>
              <button
                className="secondary-button"
                disabled={pagination.page === pagination.pages}
                onClick={() => {
                  onFilters({ ...filters, page: pagination.page + 1 });
                  showResults();
                }}
              >
                下一页
              </button>
            </nav>
          ) : null}
          {items.length > 0 ? (
            <p className="list-end">
              <span />
              慢慢来，每一步都算数。
              <span />
            </p>
          ) : null}
        </section>
        <aside className="guide-sidebar">
          <section className="start-guide">
            <div className="side-section-icon">
              <BookOpen size={21} strokeWidth={1.6} />
            </div>
            <h2>
              第一次来？
              <br />
              这样找，快一点。
            </h2>
            <ol>
              <li>
                <span>01</span>
                <div>
                  <strong>记得名字，就直接搜</strong>
                  <p>任务名、NPC、物品名都可以。</p>
                </div>
              </li>
              <li>
                <span>02</span>
                <div>
                  <strong>不记得，就选地图</strong>
                  <p>再选你的等级，缩小范围。</p>
                </div>
              </li>
              <li>
                <span>03</span>
                <div>
                  <strong>做完一步，勾一下</strong>
                  <p>下次回来，接着上次的进度。</p>
                </div>
              </li>
            </ol>
            <span className="sidebar-doodle" aria-hidden="true">
              <Compass size={94} strokeWidth={0.6} />
            </span>
          </section>
          <section className="version-note">
            <Shield size={20} strokeWidth={1.5} />
            <h3>版本对了，路才对。</h3>
            <p>
              任务目标与地点来自无限图鉴。每条标明内容完整度和来源；坐标为参考，本站尚未在游戏中实测。
            </p>
            <span>资料版本 · {catalogMetadata.build}</span>
          </section>
          <p className="personal-note">
            写给每一位
            <br />
            还在艾泽拉斯问路的冒险者。<span>愿你总能找到下一步。 ↗</span>
          </p>
        </aside>
      </div>
    </main>
  );
}

function QuestRow({
  quest,
  journal,
  onOpen,
  onBookmark,
}: {
  quest: Quest;
  journal: Journal;
  onOpen: () => void;
  onBookmark: () => void;
}) {
  const zone = zoneById.get(quest.zoneId)!;
  const progress = questProgress(quest, journal);
  const bookmarked = journal.bookmarks.includes(quest.id);
  const zoneNames: Record<string, string> = {
    tanaris: '沙',
    ungoro: '林',
    felwood: '森',
    winterspring: '雪',
  };
  return (
    <article className={`quest-row ${progress.done ? 'completed' : ''}`}>
      <button
        className="quest-open"
        onClick={onOpen}
        aria-label={`查看${quest.name}攻略，任务 ${quest.id}`}
      >
        <div className={`quest-thumbnail zone-${quest.zoneId}`}>
          {zone.mapId ? (
            <img
              src={`${import.meta.env.BASE_URL}maps/${zone.mapId}.webp`}
              alt=""
              loading="lazy"
              width="80"
              height="80"
            />
          ) : null}
          <span>
            {progress.done ? (
              <Check size={23} />
            ) : (
              (zoneNames[quest.zoneId] ?? zone.name.slice(0, 1))
            )}
          </span>
        </div>
        <div className="quest-row-text">
          <div className="row-title">
            <h3>{quest.name}</h3>
            <span className="quest-type">{quest.type}</span>
            {quest.isNew ? <span className="quest-type">新增标记</span> : null}
          </div>
          <p>{quest.summary}</p>
          <div className="row-meta">
            <span>
              <MapPin size={12} />
              {zone.shortName}
            </span>
            <span>
              {quest.minLevel && quest.minLevel > 0 ? `${quest.minLevel} 级起` : '等级待确认'}
            </span>
            <span>#{quest.id}</span>
            <span>
              {quest.contentKind === 'curated'
                ? '人工攻略'
                : quest.contentKind === 'reference'
                  ? '资料步骤'
                  : '资料待补充'}
            </span>
            <span>
              {progress.done
                ? '已完成'
                : progress.completed
                  ? `做到第 ${progress.completed} / ${progress.total} 步`
                  : `${quest.steps.length} 步攻略`}
            </span>
          </div>
        </div>
        <span className="quest-level">
          {quest.level && quest.level > 0 ? `Lv. ${quest.level}` : '等级待确认'}
        </span>
        <ChevronRight className="row-arrow" size={20} />
      </button>
      <button
        className={`row-bookmark ${bookmarked ? 'selected' : ''}`}
        aria-label={`${bookmarked ? '取消收藏' : '收藏'}${quest.name}`}
        aria-pressed={bookmarked}
        onClick={onBookmark}
      >
        <Bookmark size={18} fill={bookmarked ? 'currentColor' : 'none'} />
      </button>
    </article>
  );
}
