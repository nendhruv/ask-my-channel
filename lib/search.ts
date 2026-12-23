import { videos, type Video, type Passage } from './library';
import { clock, watchUrl, type Moment } from './moments';

// BM25 over transcript passages. The whole library is a few hundred passages, so it is ranked in memory
// with no vector store and no embedding key. The visitor's model rewrites and repeats searches when needed.
const K1 = 1.4;
const B = 0.6;
const TITLE_WEIGHT = 0.6;
const MAX_PER_VIDEO = 3;
// A topic runs across passages, so each one also takes a share of the passages beside it.
const NEIGHBOUR_WEIGHT = 0.3;

const STOP = new Set(('a an and any are as at be been but by can could did do does for from get had has have he her his how i '
  + 'if in into is it its just me my no not of on or our say said she should so some than that the their them then there '
  + 'these they this to too us was we were what when where which who why will with would you your about dhruv video videos '
  + 'think talk talks tell').split(' '));

const SYNONYMS: Record<string, string[]> = {
  price: ['cost', 'dollar', 'pay'], cost: ['price', 'dollar', 'pay'], cheap: ['cost', 'price'],
  job: ['work', 'career'], customer: ['client', 'user'], client: ['customer'],
  revenue: ['money', 'income'], employee: ['team', 'hire'], hire: ['employee', 'team'],
  replace: ['shrink', 'decline'], disappear: ['shrink', 'decline'],
  pay: ['spend', 'money', 'cost'], buy: ['spend', 'pay'],
  quit: ['leave', 'left'], phone: ['call', 'receptionist'], developer: ['engineer'], engineer: ['developer'],
};

export function stem(word: string): string {
  let w = word.replace(/'s$|'/g, '');
  if (w.length > 4 && w.endsWith('ies')) return `${w.slice(0, -3)}y`;
  if (w.length > 5 && w.endsWith('ing')) w = w.slice(0, -3);
  else if (w.length > 4 && w.endsWith('ed')) w = w.slice(0, -2);
  else if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) w = w.slice(0, -1);
  if (w.length > 3 && /([bdgmnprt])\1$/.test(w)) w = w.slice(0, -1);
  return w.length > 3 && w.endsWith('e') ? w.slice(0, -1) : w;
}

export const tokens = (text: string): string[] =>
  // A spoken price is written "$60", so it also counts as the word dollar.
  (text.toLowerCase().replace(/[’]/g, "'").replace(/\$(?=\d)/g, 'dollar ').match(/[a-z0-9']+/g) ?? []).filter((w) => !STOP.has(w)).map(stem).filter(Boolean);

const synonyms = new Map(Object.entries(SYNONYMS).map(([word, others]) => [stem(word), others.map(stem)]));

interface Doc { video: Video; passage: Passage; counts: Map<string, number>; length: number; title: Set<string> }

const docs: Doc[] = videos.flatMap((video) => {
  const title = new Set(tokens(video.title));
  return video.passages.map((passage) => {
    const words = tokens(passage.text);
    const counts = new Map<string, number>();
    for (const word of words) counts.set(word, (counts.get(word) ?? 0) + 1);
    return { video, passage, counts, length: words.length, title };
  });
});
const averageLength = docs.reduce((sum, doc) => sum + doc.length, 0) / Math.max(1, docs.length);
const frequency = new Map<string, number>();
for (const doc of docs) for (const word of doc.counts.keys()) frequency.set(word, (frequency.get(word) ?? 0) + 1);
const idf = (word: string) => {
  const n = frequency.get(word) ?? 0;
  return Math.log(1 + (docs.length - n + 0.5) / (n + 0.5));
};

function score(doc: Doc, query: Map<string, number>): number {
  let total = 0;
  for (const [word, weight] of query) {
    const count = doc.counts.get(word) ?? 0;
    if (count) {
      total += weight * idf(word) * (count * (K1 + 1)) / (count + K1 * (1 - B + (B * doc.length) / averageLength));
    }
    if (doc.title.has(word)) total += weight * TITLE_WEIGHT * idf(word);
  }
  return total;
}

export function searchVideos(question: string, limit = 6): Moment[] {
  const query = new Map<string, number>();
  for (const word of tokens(question)) query.set(word, 1);
  for (const word of [...query.keys()]) {
    for (const other of synonyms.get(word) ?? []) if (!query.has(other)) query.set(other, 0.35);
  }
  const own = docs.map((doc) => score(doc, query));
  const beside = (at: number, doc: Doc) => (docs[at]?.video === doc.video ? own[at] : 0);
  const perVideo = new Map<string, number>();
  return docs
    .map((doc, i) => ({ doc, value: own[i] && own[i] + NEIGHBOUR_WEIGHT * (beside(i - 1, doc) + beside(i + 1, doc)) }))
    .filter(({ value }) => value > 0)
    .sort((a, b) => b.value - a.value)
    .filter(({ doc }) => {
      const taken = perVideo.get(doc.video.id) ?? 0;
      perVideo.set(doc.video.id, taken + 1);
      return taken < MAX_PER_VIDEO;
    })
    .slice(0, limit)
    .map(({ doc: { video, passage } }) => ({
      videoId: video.id,
      title: video.title,
      published: video.published,
      start: passage.start,
      end: passage.end,
      timestamp: clock(passage.start),
      url: watchUrl(video.id, passage.start),
      quote: passage.text,
    }));
}
