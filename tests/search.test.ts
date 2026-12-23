import { describe, expect, it } from 'vitest';
import { videos } from '@/lib/library';
import { citedMoments, clock, momentsOf } from '@/lib/moments';
import { searchVideos } from '@/lib/search';

describe('library', () => {
  it('holds ordered passages inside each video', () => {
    for (const video of videos) {
      expect(video.passages.length).toBeGreaterThan(0);
      video.passages.forEach((p, i) => {
        expect(p.end).toBeGreaterThan(p.start);
        expect(p.start).toBeLessThan(video.duration);
        if (i) expect(p.start).toBeGreaterThan(video.passages[i - 1].start);
      });
    }
  });
});

describe('search', () => {
  // Each question names the video a person would expect among the first three moments.
  it.each([
    ['What does an AI receptionist cost to run?', 'i_-SCJ-tIeY'],
    ['What is MCP, in plain words?', 'N7mw03SLZnA'],
    ['Should a small business pay for AI agents?', 'd4YB3NgP7fw'],
    ['will AI take my job', 'LY2IobrlWWk'],
    ['which jobs are growing fastest', 'OzxQccfFmBo'],
    ['Claude Routines limits', 'MMqpZsTNV1Q'],
    ['turn a product photo into a video ad', 'at8Y6kn38yU'],
    ['rolling out Codex to engineers', 'NcjpzmoB5MM'],
    ['catching sales at night when nobody answers', 'TxbBCwefqe8'],
    ['lessons from 14 years of building software', 'mSCDdwgol4w'],
    ['why did he quit his 9-5', 'ONrCCJ-Vmqk'],
    ['two paying customers while sick', '5b7GxM4Tkz0'],
  ])('%s', (question, videoId) => {
    expect(searchVideos(question).slice(0, 3).map((m) => m.videoId)).toContain(videoId);
  });

  // The words that hold the answer, not only the right video.
  it.each([
    ['What does an AI receptionist cost to run?', /about \$60 in usage/],
    ['AI receptionist monthly cost', /about \$60 in usage/],
    ['What is MCP, in plain words?', /USB-C|single standard/],
    ['how much does an AI tool cost to build', /cost to get an AI tool built/],
    ['Which jobs is AI replacing?', /postal service clerks/],
    ['jobs shrinking', /postal service clerks/],
  ])('%s finds the words that answer it', (question, words) => {
    expect(searchVideos(question).some((m) => words.test(m.quote))).toBe(true);
  });

  it('finds nothing for words the videos never use', () => {
    expect(searchVideos('zebra xylophone')).toEqual([]);
    expect(searchVideos('the of and')).toEqual([]);
  });
});

describe('moments', () => {
  const found = searchVideos('MCP server');
  it('keeps only the moments an answer links to', () => {
    expect(citedMoments(`See [${found[1].timestamp}](${found[1].url}).`, found)).toEqual([found[1]]);
    expect(citedMoments('No link here.', found)).toEqual([]);
  });
  it('survives results that are not moments', () => {
    expect(momentsOf(null)).toEqual([]);
    expect(momentsOf('Tool error: down')).toEqual([]);
    expect(momentsOf('{"moments":[{"videoId":"x"}]}')).toEqual([]);
  });
  it('writes times', () => expect([clock(0), clock(65), clock(640)]).toEqual(['0:00', '1:05', '10:40']));
});
