'use client';

import { useEffect, useMemo } from 'react';
import type { ChatTurn } from '@tensorpass/aiconnect-react';
import { citedMoments, clock, momentsOf, type Moment } from '@/lib/moments';

interface Props {
  turn: ChatTurn;
  onPlay: (videoId: string, start: number) => void;
  onMarks: (moments: Moment[]) => void;
}

/** One card per moment the answer cites, so the cards never show a search result the answer left out. */
export function MomentCards({ turn, onPlay, onMarks }: Props) {
  const cited = useMemo(() => {
    const found = turn.tools.filter((t) => t.call.name === 'search_videos').flatMap((t) => momentsOf(t.result));
    return citedMoments(turn.answer, found);
  }, [turn]);
  const key = cited.map((m) => `${m.videoId}:${m.start}`).join();

  useEffect(() => {
    if (key) onMarks(cited);
    // The key holds everything the marks depend on; `cited` is a new array on each streamed word.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, onMarks]);

  if (!cited.length) return null;
  return (
    <ul className="moments">
      {cited.map((m) => (
        <li key={`${m.videoId}:${m.start}`}>
          <button type="button" onClick={() => onPlay(m.videoId, m.start)}>
            <span className="still">
              {/* YouTube's own thumbnail, already sized for this. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`https://i.ytimg.com/vi/${m.videoId}/mqdefault.jpg`} alt="" width={320} height={180} loading="lazy" />
              <span className="time">{clock(m.start)}</span>
            </span>
            <span className="words">
              <strong>{m.title}</strong>
              <q>{m.quote}</q>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
