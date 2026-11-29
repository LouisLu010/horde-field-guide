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
import { quests, zones } from '../data/quests.ts';
import { filterQuests, questProgress } from '../lib/quest-utils.ts';
import type { Journal, Quest, QuestFilters, ZoneId } from '../types.ts';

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
  const lastQuest = quests.find((quest) => quest.id === journal.lastQuestId);
  const isJournal = filters.view === 'journal';
  const clearFilters = () =>
    onFilters({ ...filters, query: '', zoneId: 'all', playerLevel: null, status: 'all' });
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
              src="/journey.jpg"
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
                  : '找谁接、去哪做、怎么交，都拆成简单几步。'}
              </p>
            </div>
            <span className="total-count">{quests.length} 篇已整理</span>
          </div>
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
            {zones.map((zone) => (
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
              显示满足 {filters.playerLevel} 级门槛的任务，前置条件请查看详情。
              <button
                aria-label="清除等级筛选"
                onClick={() => onFilters({ ...filters, playerLevel: null })}
              >
                <X size={14} />
              </button>
            </div>
          ) : null}
          <div className="quest-list">
            {items.map((quest) => (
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
                    : '第一版收录了 12 条任务。可以换个物品名搜索，或去无限百科继续查找。'}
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
            <p>任务目标已核对无限服社区数据。地图坐标仍是参考，未在游戏中实测；每篇都附了来源。</p>
            <span>本次整理 · 2026.11.29</span>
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
  const zone = zones.find((item) => item.id === quest.zoneId)!;
  const progress = questProgress(quest, journal);
  const bookmarked = journal.bookmarks.includes(quest.id);
  const zoneNames: Record<ZoneId, string> = {
    tanaris: '沙',
    ungoro: '林',
    felwood: '森',
    winterspring: '雪',
  };
  return (
    <article className={`quest-row ${progress.done ? 'completed' : ''}`}>
      <button className="quest-open" onClick={onOpen} aria-label={`查看${quest.name}攻略`}>
        <div className={`quest-thumbnail zone-${quest.zoneId}`}>
          <img src={`/maps/${zone.mapId}.webp`} alt="" loading="lazy" width="80" height="80" />
          <span>{progress.done ? <Check size={23} /> : zoneNames[quest.zoneId]}</span>
        </div>
        <div className="quest-row-text">
          <div className="row-title">
            <h3>{quest.name}</h3>
            <span className="quest-type">{quest.type}</span>
          </div>
          <p>{quest.summary}</p>
          <div className="row-meta">
            <span>
              <MapPin size={12} />
              {zone.shortName}
            </span>
            <span>{quest.minLevel} 级可接</span>
            <span>
              {progress.done
                ? '已完成'
                : progress.completed
                  ? `做到第 ${progress.completed} / ${progress.total} 步`
                  : `${quest.steps.length} 步攻略`}
            </span>
          </div>
        </div>
        <span className="quest-level">Lv. {quest.level}</span>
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
