// Shared by the server's tools and the page's cards. It holds no transcript, so the browser stays light.
export interface Moment {
  videoId: string;
  title: string;
  published: string;
  start: number;
  end: number;
  timestamp: string;
  url: string;
  quote: string;
}

export function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export const watchUrl = (videoId: string, start = 0) =>
  `https://www.youtube.com/watch?v=${videoId}${start > 0 ? `&t=${Math.floor(start)}s` : ''}`;

const isMoment = (value: unknown): value is Moment => {
  const m = value as Moment | null;
  return typeof m === 'object' && m !== null && typeof m.videoId === 'string' && /^[\w-]{11}$/.test(m.videoId)
    && typeof m.start === 'number' && typeof m.title === 'string' && typeof m.quote === 'string';
};

/** The moments in a search_videos result, or none when the tool failed or answered something else. */
export function momentsOf(result: string | null): Moment[] {
  if (!result) return [];
  try {
    const parsed = JSON.parse(result) as { moments?: unknown };
    return Array.isArray(parsed.moments) ? parsed.moments.filter(isMoment) : [];
  } catch {
    return [];
  }
}

/** The moments an answer links to, matched on video and second. */
export function citedMoments(answer: string, found: Moment[]): Moment[] {
  const cited = new Set<string>();
  const link = /youtube\.com\/watch\?v=([\w-]{11})(?:&(?:amp;)?t=(\d+))?/g;
  for (const [, id, t] of answer.matchAll(link)) cited.add(`${id}:${t ?? 0}`);
  const seen = new Set<string>();
  return found.filter((m) => {
    const key = `${m.videoId}:${m.start}`;
    if (!cited.has(key) || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
