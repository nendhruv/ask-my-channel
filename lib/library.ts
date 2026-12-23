import library from '@/data/library.json';
import config from '@/channel.config.json';

export interface Passage { start: number; end: number; text: string }
export interface Video { id: string; title: string; published: string; duration: number; passages: Passage[] }

export const videos = library as Video[];
export const channel = config;

export const videoById = (id: string) => videos.find((video) => video.id === id);
