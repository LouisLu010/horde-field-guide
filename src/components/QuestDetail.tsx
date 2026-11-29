import {
  ArrowLeft,
  ArrowRight,
  Backpack,
  Bookmark,
  Check,
  CheckCheck,
  ChevronDown,
  ExternalLink,
  Flag,
  Lightbulb,
  MapPin,
  NotebookPen,
} from 'lucide-react';
import { useState } from 'react';
import { catalogMetadata, questById, zoneById } from '../data/quests.ts';
import { questProgress } from '../lib/quest-utils.ts';
import type { Journal, Quest } from '../types.ts';
import { QuestMap } from './QuestMap.tsx';

interface QuestDetailProps {
  quest: Quest;
  journal: Journal;
  saved: boolean;
  onBack: () => void;
  onBookmark: () => void;
  onStep: (index: number) => void;
  onNote: (note: string) => void;
  onNext: (questId: number) => void;
}

export function QuestDetail({
  quest,
  journal,
  saved,
  onBack,
  onBookmark,
  onStep,
  onNote,
  onNext,
}: QuestDetailProps) {
  const [activeLocation, setActiveLocation] = useState(0);
  const zone = zoneById.get(quest.zoneId)!;
  const progress = questProgress(quest, journal);
  const completed = journal.steps[quest.id] ?? [];
  const bookmarked = journal.bookmarks.includes(quest.id);

  return (
    <main id="main-content" className="detail-page page-width">
      <button className="back-link" onClick={onBack}>
        <ArrowLeft size={17} />
        回到任务列表
      </button>
      <div className="detail-title-row">
        <div>
          <div className="quest-meta">
            <span>
              <MapPin size={14} />
              {zone.name}
            </span>
            <span>{quest.level && quest.level > 0 ? `Lv. ${quest.level}` : '等级待确认'}</span>
            <span>{quest.type}</span>
            <span>任务 #{quest.id}</span>
          </div>
          <h1>{quest.name}</h1>
          <p className="detail-objective">{quest.objective}</p>
        </div>
        <button
          className={`bookmark-button ${bookmarked ? 'is-saved' : ''}`}
          aria-pressed={bookmarked}
          onClick={onBookmark}
        >
          <Bookmark size={18} fill={bookmarked ? 'currentColor' : 'none'} />
          {bookmarked ? '已收藏' : '收藏任务'}
        </button>
      </div>
      <div className="detail-columns">
        <div className="detail-main">
          <div
            className={`content-notice ${quest.contentKind === 'incomplete' ? 'incomplete' : ''}`}
          >
            <strong>
              {quest.contentKind === 'curated'
                ? '人工详细攻略'
                : quest.contentKind === 'reference'
                  ? '资料步骤'
                  : '资料待补充'}
            </strong>
            <p>
              {quest.contentKind === 'curated'
                ? '已人工整理步骤与常见卡点，尚未在游戏内实测。'
                : quest.contentKind === 'reference'
                  ? '根据任务目标、接取人与交付地点整理。精确走法及特殊触发条件请结合游戏日志核对。'
                  : '接取、目标或交付资料存在缺项。下面展示已知内容，缺失信息请通过游戏日志或原始资料核对。'}
            </p>
            {quest.isNew ? <span>来源标记为无限服新增或关联新增内容</span> : null}
          </div>
          {quest.availabilityNote ? (
            <p className="availability-note" role="note">
              {quest.availabilityNote}
            </p>
          ) : null}
          <div className="preparation">
            <div>
              <Flag size={18} />
              <p>
                <strong>出发前确认</strong>
                {quest.prerequisites}
              </p>
            </div>
            <div>
              <Backpack size={18} />
              <p>
                <strong>带上这些</strong>
                {quest.supplies}
              </p>
            </div>
          </div>
          {quest.restrictions?.length ? (
            <p className="quest-restrictions">
              接取条件参考：{quest.restrictions.join('；')}。{quest.faction}
            </p>
          ) : null}
          <section className="steps-section" aria-labelledby="steps-heading">
            <div className="section-title">
              <h2 id="steps-heading">
                {quest.contentKind === 'curated'
                  ? '跟着这几步，就好了。'
                  : '这条任务，按步骤查看。'}
              </h2>
              <span className="steps-count">
                {progress.completed} / {progress.total} 步
              </span>
            </div>
            <div
              className="progress-track"
              role="progressbar"
              aria-label="任务完成进度"
              aria-valuenow={progress.completed}
              aria-valuemin={0}
              aria-valuemax={progress.total}
            >
              <span style={{ width: `${(progress.completed / progress.total) * 100}%` }} />
            </div>
            <ol className="quest-steps">
              {quest.steps.map((step, index) => (
                <li key={index} className={completed.includes(index) ? 'done' : ''}>
                  <label className="step-check">
                    <input
                      type="checkbox"
                      checked={completed.includes(index)}
                      onChange={() => onStep(index)}
                      aria-label={`完成第 ${index + 1} 步：${step.title}`}
                    />
                    <span aria-hidden="true">
                      {completed.includes(index) ? (
                        <Check size={17} />
                      ) : (
                        String(index + 1).padStart(2, '0')
                      )}
                    </span>
                  </label>
                  <div className="step-content">
                    <h3>{step.title}</h3>
                    <p>{step.body}</p>
                    {step.locationIndex !== undefined ? (
                      <button
                        className="step-location"
                        onClick={() => {
                          setActiveLocation(step.locationIndex!);
                          if (window.innerWidth < 900)
                            document.getElementById('map-heading')?.scrollIntoView({
                              behavior: window.matchMedia('(prefers-reduced-motion: reduce)')
                                .matches
                                ? 'instant'
                                : 'smooth',
                              block: 'center',
                            });
                        }}
                      >
                        <MapPin size={13} />
                        {quest.locations[step.locationIndex].area}
                        <ArrowRight size={13} />
                      </button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ol>
            {progress.done ? (
              <div className="completion-message" role="status">
                <CheckCheck size={24} />
                <div>
                  <strong>这段旅途，完成了。</strong>
                  <span>进度已记录。要修改的话，取消勾选对应步骤即可。</span>
                </div>
              </div>
            ) : (
              <p className="save-hint">
                <Check size={14} />
                {saved
                  ? '每做完一步，点一下左侧圆圈。进度自动保存在这台设备。'
                  : '浏览器暂时不能保存，当前步骤仍可勾选。关闭页面后可能丢失。'}
              </p>
            )}
          </section>
          <section className="tips-section" aria-labelledby="tips-heading">
            <h2 id="tips-heading">
              <Lightbulb size={19} />
              卡在这里了？
            </h2>
            {quest.tips.map((tip) => (
              <details key={tip.title} open>
                <summary>
                  {tip.title}
                  <ChevronDown size={16} />
                </summary>
                <p>{tip.body}</p>
              </details>
            ))}
          </section>
          <details className="source-details">
            <summary>
              资料来源与版本说明
              <ChevronDown size={16} />
            </summary>
            <div>
              <p>
                资料来自「无限图鉴 wuxianwow.com」，版本 {catalogMetadata.build}
                。任务目标与等级来自客户端／服务器缓存；接取条件和地点包含社区补充数据。本站未进行游戏内实测。
              </p>
              <p>
                地点可能来自 QuestieDB、RestedXP、EG Link、Polestar
                或客户端标记，具体见地点说明。缺失位置不会补造。任务 ID：
                {quest.id}。资料核对日期：{quest.reviewedAt}。
              </p>
              {quest.supplementFields?.length ? (
                <p>
                  补充字段：{quest.supplementFields.join('、')}。取自 Polestar forever-db{' '}
                  {catalogMetadata.supplement.version}（客户端 {catalogMetadata.supplement.build}
                  ），只补缺项；版本较旧，仍需游戏内核对。部分名称保留上游英文。
                </p>
              ) : null}
              {quest.supplementFields?.length ? (
                <a
                  href={`https://github.com/fitzforge/polestar/tree/${catalogMetadata.supplement.commit}/forever-db`}
                  target="_blank"
                  rel="noreferrer"
                >
                  查看 Polestar 补充资料 <ExternalLink size={13} />
                </a>
              ) : null}
              <a href={quest.sourceUrl} target="_blank" rel="noreferrer">
                查看原始任务资料
                <ExternalLink size={13} />
              </a>
            </div>
          </details>
        </div>
        <aside className="detail-aside">
          <QuestMap quest={quest} activeLocation={activeLocation} onLocation={setActiveLocation} />
          <section className="note-panel">
            <h2>
              <NotebookPen size={18} />
              给自己留句话
            </h2>
            <label className="sr-only" htmlFor="quest-note">
              任务便签
            </label>
            <textarea
              id="quest-note"
              value={journal.notes[quest.id] ?? ''}
              maxLength={1000}
              onChange={(event) => onNote(event.target.value)}
              placeholder="比如：今天做到第二步，明天继续。"
              rows={3}
            />
            <span>
              {saved ? '仅保存在此浏览器' : '暂时无法保存'} ·{' '}
              {(journal.notes[quest.id] ?? '').length}/1000
            </span>
          </section>
          {quest.relations?.length ? (
            <section className="quest-relations" aria-labelledby="relations-heading">
              <h2 id="relations-heading">前置与后续任务</h2>
              {quest.relations.map((relation) => (
                <div key={relation.label}>
                  <h3>{relation.label}</h3>
                  {relation.ids.map((id) => {
                    const related = questById.get(id);
                    return related ? (
                      <button key={id} onClick={() => onNext(id)}>
                        {related.name}
                        <span>
                          #{id} ·{' '}
                          {related.minLevel && related.minLevel > 0
                            ? `${related.minLevel} 级起`
                            : '等级待确认'}{' '}
                          <ArrowRight size={13} />
                        </span>
                      </button>
                    ) : (
                      <a
                        key={id}
                        href={`https://wuxianwow.com/quest/${id}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        任务 #{id} · 查看来源 <ExternalLink size={13} />
                      </a>
                    );
                  })}
                </div>
              ))}
              <p>任务关系含社区资料。“前序线索”不等于必做条件；互斥任务请先核对游戏日志。</p>
            </section>
          ) : null}
          {quest.nextQuest &&
          !quest.relations?.some((relation) => relation.label === '后续任务') ? (
            <div className="next-quest">
              <span>这条任务之后</span>
              <strong>{quest.nextQuest.name}</strong>
              {quest.nextQuest.id ? (
                <button onClick={() => onNext(quest.nextQuest!.id!)}>
                  看下一条攻略
                  <ArrowRight size={16} />
                </button>
              ) : (
                <p>后续攻略尚未收录，请查看游戏内任务日志。</p>
              )}
            </div>
          ) : null}
        </aside>
      </div>
    </main>
  );
}
