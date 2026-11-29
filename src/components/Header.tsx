import { BookOpen, Bookmark, Compass, Type } from 'lucide-react';

interface HeaderProps {
  view: 'all' | 'journal';
  onView: (view: 'all' | 'journal') => void;
  largeText: boolean;
  onTextSize: () => void;
}

export function Header({ view, onView, largeText, onTextSize }: HeaderProps) {
  return (
    <header className="site-header">
      <div className="header-inner">
        <a className="brand" href="#quests" onClick={() => onView('all')} aria-label="部落旅途首页">
          <span className="brand-icon">
            <Compass size={26} strokeWidth={1.5} />
          </span>
          <span>
            <strong>部落旅途</strong>
            <small>HORDE FIELD GUIDE</small>
          </span>
        </a>
        <nav className="main-nav" aria-label="主导航">
          <button
            className={view === 'all' ? 'nav-item active' : 'nav-item'}
            aria-current={view === 'all' ? 'page' : undefined}
            onClick={() => onView('all')}
          >
            <BookOpen size={17} />
            任务攻略
          </button>
          <button
            className={view === 'journal' ? 'nav-item active' : 'nav-item'}
            aria-current={view === 'journal' ? 'page' : undefined}
            onClick={() => onView('journal')}
          >
            <Bookmark size={17} />
            我的旅途
          </button>
        </nav>
        <div className="header-tools">
          <span className="edition">无限服 · 部落</span>
          <button
            className={`text-size-button ${largeText ? 'selected' : ''}`}
            onClick={onTextSize}
            aria-pressed={largeText}
            title="切换大字模式"
          >
            <Type size={20} />
            <span>大字模式</span>
          </button>
        </div>
      </div>
    </header>
  );
}
