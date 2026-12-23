'use client';

import type { ShelfVideo } from './Shelf';

export interface Playing { videoId: string; start: number; take: number }

export function Player({ playing, shelf }: { playing: Playing | null; shelf: ShelfVideo[] }) {
  if (!playing) return null;
  const title = shelf.find((v) => v.id === playing.videoId)?.title ?? 'Video';
  return (
    <iframe
      key={playing.take}
      className="player"
      title={title}
      src={`https://www.youtube-nocookie.com/embed/${playing.videoId}?start=${playing.start}&autoplay=1&rel=0`}
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
      referrerPolicy="strict-origin-when-cross-origin"
      allowFullScreen
    />
  );
}
