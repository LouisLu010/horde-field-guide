import { Check, Copy, Expand, MapPin, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { zones } from '../data/quests.ts';
import type { Quest } from '../types.ts';

interface QuestMapProps {
  quest: Quest;
  activeLocation: number;
  onLocation: (index: number) => void;
}

export function QuestMap({ quest, activeLocation, onLocation }: QuestMapProps) {
  const zone = zones.find((item) => item.id === quest.zoneId)!;
  const selected = quest.locations[activeLocation];
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const hasCoords = selected.x !== undefined && selected.y !== undefined;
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

  const renderMap = (expanded = false) => (
    <div className={`map-canvas ${expanded ? 'expanded' : ''}`}>
      <img
        src={`/maps/${zone.mapId}.webp`}
        alt={`${zone.name}游戏地图，任务地点用数字标记`}
        width="1002"
        height="668"
      />
      <div className="map-markers">
        {quest.locations.map((location, index) =>
          location.zoneId === quest.zoneId &&
          location.x !== undefined &&
          location.y !== undefined ? (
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
  );

  return (
    <section className="map-panel" aria-labelledby="map-heading">
      <div className="panel-heading">
        <h2 id="map-heading">
          <MapPin size={18} />
          去哪儿做
        </h2>
        <button
          className="icon-button"
          onClick={() => dialogRef.current?.showModal()}
          aria-label="放大地图"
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
          <p className="unlocated">
            {selected.zoneId
              ? '暂无核实坐标，请按文字说明寻找。'
              : '地点在另一张地图，请按文字说明前往。'}
          </p>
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
        坐标来自社区参考，可能与无限服实机有差异。标记表示地点，不是实际行走路线。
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
