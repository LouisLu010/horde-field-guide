import { Check, Copy, Expand, MapPin, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { zoneById } from '../data/quests.ts';
import type { Quest } from '../types.ts';

interface QuestMapProps {
  quest: Quest;
  activeLocation: number;
  onLocation: (index: number) => void;
}

export function QuestMap({ quest, activeLocation, onLocation }: QuestMapProps) {
  const selected = quest.locations[activeLocation];
  const zone = zoneById.get(selected.zoneId ?? quest.zoneId)!;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const hasCoords =
    Boolean(zone.mapId) &&
    selected.zoneId === zone.id &&
    selected.x !== undefined &&
    selected.y !== undefined;
  const coords = hasCoords ? `${selected.x!.toFixed(1)}, ${selected.y!.toFixed(1)}` : '';

  useEffect(() => {
    setCopied(false);
    setCopyError(false);
  }, [activeLocation]);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const copyCoordinates = async () => {
    try {
      await navigator.clipboard.writeText(`${zone.name} ${coords}`);
      setCopied(true);
    } catch {
      setCopyError(true);
    }
  };

  const renderMap = (expanded = false) =>
    zone.mapId ? (
      <div className={`map-canvas ${expanded ? 'expanded' : ''}`}>
        <img
          src={`${import.meta.env.BASE_URL}maps/${zone.mapId}.webp`}
          alt={`${zone.name}游戏地图，任务地点用数字标记`}
          width="1002"
          height="668"
        />
        <div className="map-markers">
          {quest.locations.map((location, index) =>
            location.zoneId === zone.id && location.x !== undefined && location.y !== undefined ? (
              <button
                key={index}
                className={`map-marker ${activeLocation === index ? 'selected' : ''} ${location.kind}`}
                style={{ left: `${location.x}%`, top: `${location.y}%` }}
                onClick={() => onLocation(index)}
                aria-label={`地点 ${index + 1}：${location.name}`}
                aria-pressed={activeLocation === index}
              >
                <span>{index + 1}</span>
              </button>
            ) : null,
          )}
        </div>
        <span className="map-direction" aria-hidden="true">
          N<span>↑</span>
        </span>
      </div>
    ) : (
      <div className="map-unavailable">
        <MapPin size={30} />
        <strong>{zone.name}</strong>
        <p>该地区暂无可用底图。请按任务文字和已知地点查找。</p>
      </div>
    );

  return (
    <section className="map-panel" aria-labelledby="map-heading">
      <div className="panel-heading">
        <h2 id="map-heading">
          <MapPin size={18} />
          去哪儿做 · {zone.name}
        </h2>
        <button
          className="icon-button"
          onClick={() => dialogRef.current?.showModal()}
          aria-label="放大地图"
          disabled={!zone.mapId}
        >
          <Expand size={18} />
        </button>
      </div>
      {renderMap()}
      <div className="map-location-tabs" aria-label="选择任务地点">
        {quest.locations.map((location, index) => (
          <button
            key={index}
            className={activeLocation === index ? 'selected' : ''}
            onClick={() => onLocation(index)}
            aria-pressed={activeLocation === index}
          >
            <span>{index + 1}</span>
            {location.kind === 'start'
              ? '接任务'
              : location.kind === 'end'
                ? '交任务'
                : `目标${quest.locations.length > 2 ? ` ${index}` : ''}`}
          </button>
        ))}
      </div>
      <div className="location-info" aria-live="polite">
        <strong>{selected.name}</strong>
        <span>{selected.area}</span>
        {hasCoords ? (
          <button
            className="coordinate-button"
            onClick={copyCoordinates}
            aria-label={`复制坐标 ${coords}`}
          >
            <span>{coords}</span>
            {copied ? <Check size={14} /> : <Copy size={14} />}
          </button>
        ) : (
          <p className="unlocated">暂无核实坐标，请按文字说明寻找。</p>
        )}
        {copied ? (
          <span className="copy-status" role="status">
            坐标已复制
          </span>
        ) : null}
        {copyError ? (
          <p role="status" className="unlocated">
            复制不可用，可手动记录上方坐标。
          </p>
        ) : null}
      </div>
      <p className="map-note">
        {selected.source
          ? `地点来源：${({ questie: 'QuestieDB', rxp: 'RestedXP', ingame: '社区实测', poi: '客户端标记', pscorr: 'Polestar', 'polestar-data': 'Polestar（较旧版本的补充位置）', riding_questie: 'QuestieDB', riding_eglink: 'EG Link' } as Record<string, string>)[selected.source] ?? '社区资料'}。`
          : ''}
        坐标为参考，本站未实测。跨地区时地图随地点切换；标记不表示行走路线。
      </p>
      <dialog
        ref={dialogRef}
        className="map-dialog"
        aria-labelledby="expanded-map-heading"
        onClick={(event) => {
          if (event.target === event.currentTarget) dialogRef.current?.close();
        }}
      >
        <div className="dialog-header">
          <h2 id="expanded-map-heading">{zone.name} · 任务地点</h2>
          <button
            className="icon-button"
            onClick={() => dialogRef.current?.close()}
            aria-label="关闭大地图"
          >
            <X size={22} />
          </button>
        </div>
        {renderMap(true)}
        <p className="dialog-caption">
          {activeLocation + 1} · {selected.name}　{coords || selected.area}
        </p>
      </dialog>
    </section>
  );
}
