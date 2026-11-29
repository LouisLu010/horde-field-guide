import { Compass } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Header } from './components/Header.tsx';
import { QuestDetail } from './components/QuestDetail.tsx';
import { QuestList } from './components/QuestList.tsx';
import { questById } from './data/quests.ts';
import { useJournal } from './hooks/useJournal.ts';
import { getQuestFromHash, toggleBookmark, toggleStep } from './lib/quest-utils.ts';
import type { Quest, QuestFilters } from './types.ts';

const defaultFilters: QuestFilters = {
  query: '',
  zoneId: 'all',
  playerLevel: null,
  view: 'all',
  status: 'all',
  scope: 'leveling',
  content: 'all',
  category: 'all',
  page: 1,
};

export function App() {
  const { journal, setJournal, saved } = useJournal();
  const [hash, setHash] = useState(window.location.hash);
  const [filters, setFilters] = useState(defaultFilters);
  const quest = getQuestFromHash(hash);
  const view = hash === '#journal' ? 'journal' : 'all';
  const invalidQuest = hash.startsWith('#quest/') && !quest;

  useEffect(() => {
    const syncHash = () => {
      setHash(window.location.hash);
      window.scrollTo({ top: 0, behavior: 'instant' });
    };
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);

  useEffect(() => {
    document.title = quest
      ? `${quest.name}攻略 · 部落旅途`
      : view === 'journal'
        ? '我的旅途 · 部落旅途'
        : '部落旅途 · 下一步，在这里';
    if (quest)
      setJournal((previous) =>
        previous.lastQuestId === quest.id ? previous : { ...previous, lastQuestId: quest.id },
      );
  }, [quest, view, setJournal]);

  const openQuest = (next: Quest) => {
    window.location.hash = `quest/${next.id}`;
  };
  const changeView = (next: 'all' | 'journal') => {
    setFilters({ ...defaultFilters, view: next });
    window.location.hash = next === 'journal' ? 'journal' : 'quests';
  };

  return (
    <div className={journal.largeText ? 'app large-text' : 'app'}>
      <a
        className="skip-link"
        href="#main-content"
        onClick={(event) => {
          event.preventDefault();
          const main = document.getElementById('main-content');
          main?.setAttribute('tabindex', '-1');
          main?.focus();
          main?.scrollIntoView({ block: 'start' });
        }}
      >
        跳到正文
      </a>
      <Header
        view={view}
        onView={changeView}
        largeText={journal.largeText}
        onTextSize={() =>
          setJournal((previous) => ({ ...previous, largeText: !previous.largeText }))
        }
      />
      {!saved ? (
        <div className="storage-warning" role="status">
          这个浏览器暂时无法保存进度，仍可查看攻略；关闭页面后，勾选和便签可能丢失。
        </div>
      ) : null}
      {invalidQuest ? (
        <div className="invalid-route" role="status">
          这条攻略还没有收录，下面可以搜索现有任务。
        </div>
      ) : null}
      {quest ? (
        <QuestDetail
          key={quest.id}
          quest={quest}
          journal={journal}
          saved={saved}
          onBack={() => {
            window.location.hash = filters.view === 'journal' ? 'journal' : 'quests';
          }}
          onBookmark={() => setJournal((previous) => toggleBookmark(previous, quest.id))}
          onStep={(index) => setJournal((previous) => toggleStep(previous, quest, index))}
          onNote={(note) =>
            setJournal((previous) => ({
              ...previous,
              notes: { ...previous.notes, [quest.id]: note },
            }))
          }
          onNext={(id) => {
            const next = questById.get(id);
            if (next) openQuest(next);
          }}
        />
      ) : (
        <QuestList
          filters={{ ...filters, view }}
          onFilters={(next) => {
            const changed = Object.keys(next).some(
              (key) =>
                key !== 'page' &&
                next[key as keyof QuestFilters] !== filters[key as keyof QuestFilters],
            );
            setFilters({ ...next, page: changed ? 1 : next.page });
            if (next.view !== view)
              window.location.hash = next.view === 'journal' ? 'journal' : 'quests';
          }}
          journal={journal}
          onQuest={openQuest}
          onBookmark={(id) => setJournal((previous) => toggleBookmark(previous, id))}
        />
      )}
      <footer className="site-footer page-width">
        <span>
          <Compass size={17} />
          部落旅途<span className="footer-dot">·</span>给冒险，一点方向。
        </span>
        <p>玩家制作的非官方任务手册。游戏画面及地图 © Blizzard Entertainment。</p>
      </footer>
    </div>
  );
}
