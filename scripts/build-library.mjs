// Turns the captions of scripts/fetch-captions.sh into data/library.json: one entry per video,
// each cut into passages of about 30 seconds that open at a sentence where the captions allow it.
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.argv[2] ?? 'captions';
const channel = JSON.parse(readFileSync('channel.config.json', 'utf8'));
const corrections = channel.corrections.map(([from, to]) => [new RegExp(from, 'gi'), to]);

const TARGET_SECONDS = 25;
const MAX_SECONDS = 45;

function wordsOf(captions) {
  const words = [];
  for (const event of captions.events ?? []) {
    for (const seg of event.segs ?? []) {
      const text = seg.utf8.replace(/\[[^\]]*\]|>>/g, ' ').trim();
      if (text) words.push({ at: (event.tStartMs + (seg.tOffsetMs ?? 0)) / 1000, text });
    }
  }
  return words.sort((a, b) => a.at - b.at);
}

function passagesOf(words, duration) {
  const passages = [];
  let open = [];
  const close = (end) => {
    if (!open.length) return;
    let text = open.map((w) => w.text).join(' ').replace(/\s+/g, ' ').trim();
    for (const [from, to] of corrections) text = text.replace(from, to);
    passages.push({ start: Math.floor(open[0].at), end: Math.ceil(end), text });
    open = [];
  };
  for (const word of words) {
    if (open.length) {
      const length = word.at - open[0].at;
      const sentenceEnded = /[.?!]["']?$/.test(open.at(-1).text);
      if ((length >= TARGET_SECONDS && sentenceEnded) || length >= MAX_SECONDS) close(word.at);
    }
    open.push(word);
  }
  close(duration);
  return passages;
}

const videos = readdirSync(dir)
  .filter((f) => f.endsWith('.info.json'))
  .map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')))
  .filter((info) => info._type !== 'playlist' && info.duration)
  .flatMap((info) => {
    const file = ['en-orig', 'en'].map((l) => join(dir, `${info.id}.${l}.json3`)).find(existsSync);
    if (!file) {
      console.warn(`No captions for ${info.id} (${info.title}), skipped`);
      return [];
    }
    const d = info.upload_date;
    return [{
      id: info.id,
      title: info.title,
      published: `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}`,
      duration: info.duration,
      passages: passagesOf(wordsOf(JSON.parse(readFileSync(file, 'utf8'))), info.duration),
    }];
  })
  .sort((a, b) => b.published.localeCompare(a.published));

writeFileSync('data/library.json', JSON.stringify(videos, null, 1) + '\n');
console.log(`${videos.length} videos, ${videos.reduce((n, v) => n + v.passages.length, 0)} passages`);
