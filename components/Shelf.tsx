'use client';

import { clock, type Moment } from '@/lib/moments';
import type { Playing } from './Player';

export interface ShelfVideo { id: string; title: string; duration: number }

interface Props {
  videos: ShelfVideo[];
  marks: Moment[];
  playing: Playing | null;
  onPlay: (videoId: string, start: number) => void;
}

/** Every video as a strip as long as the video. Those the latest answer came from move to the top, marked at the moment. */
export function Shelf({ videos, marks, playing, onPlay }: Props) {
  const longest = Math.max(...videos.map((v) => v.duration));
  const cited = new Set(marks.map((m) => m.videoId));
  const ordered = [...videos.filter((v) => cited.has(v.id)), ...videos.filter((v) => !cited.has(v.id))];
  return (
    <ol className="shelf">
      {ordered.map((video) => {
        const own = marks.filter((m) => m.videoId === video.id);
        return (
          <li key={video.id} data-cited={own.length > 0 || undefined} data-playing={playing?.videoId === video.id || undefined}>
            <button type="button" className="title" onClick={() => onPlay(video.id, 0)}>
              <span>{video.title}</span>
              <span className="length">{clock(video.duration)}</span>
            </button>
            <div className="strip" style={{ width: `${(video.duration / longest) * 100}%` }}>
              {own.map((m) => (
                <button
                  key={m.start}
                  type="button"
                  className="mark"
                  style={{ left: `${(m.start / video.duration) * 100}%`, width: `${((m.end - m.start) / video.duration) * 100}%` }}
                  aria-label={`Play ${video.title} from ${clock(m.start)}`}
                  onClick={() => onPlay(video.id, m.start)}
                />
              ))}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
