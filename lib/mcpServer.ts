import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { channel, videoById, videos } from './library';
import { clock, watchUrl } from './moments';
import { searchVideos } from './search';

const json = (value: unknown) => ({ content: [{ type: 'text' as const, text: JSON.stringify(value) }] });
const readOnly = { readOnlyHint: true, openWorldHint: false };
const MAX_SECTION_SECONDS = 300;

export function createServer(): McpServer {
  const server = new McpServer({ name: 'ask-my-channel', version: '0.1.0' });

  server.registerTool('search_videos', {
    title: 'Search the videos',
    description: `Finds the moments in ${channel.name}'s YouTube videos that match a query. Returns the words spoken, the `
      + 'video, the timestamp and a link to that second. Use short keyword queries, and search again with other words '
      + 'when the first results do not answer the question.',
    inputSchema: {
      query: z.string().min(1).max(300).describe('Keywords for the topic, such as "AI receptionist monthly cost"'),
      limit: z.number().int().min(1).max(10).optional().describe('How many moments to return, 6 by default'),
    },
    annotations: readOnly,
  }, async ({ query, limit }) => json({ moments: searchVideos(query, limit) }));

  server.registerTool('get_transcript_section', {
    title: 'Read a part of a video',
    description: 'Returns the transcript of one video between two times, up to 5 minutes. Use it to read around a moment '
      + 'search_videos found, when the quote alone is cut short.',
    inputSchema: {
      videoId: z.string().describe('The videoId from search_videos or list_videos'),
      start: z.number().min(0).describe('Start, in seconds'),
      end: z.number().min(0).describe('End, in seconds'),
    },
    annotations: readOnly,
  }, async ({ videoId, start, end }) => {
    const video = videoById(videoId);
    if (!video) return { ...json({ error: `No video has the id ${videoId}. Call list_videos for the ids.` }), isError: true };
    if (end <= start) return { ...json({ error: 'end must be after start.' }), isError: true };
    const until = Math.min(end, start + MAX_SECTION_SECONDS);
    return json({
      videoId,
      title: video.title,
      passages: video.passages.filter((p) => p.end > start && p.start < until)
        .map((p) => ({ timestamp: clock(p.start), url: watchUrl(videoId, p.start), text: p.text })),
    });
  });

  server.registerTool('list_videos', {
    title: 'List the videos',
    description: 'Lists every video on the channel, newest first, with its title, date, length and link.',
    inputSchema: {},
    annotations: readOnly,
  }, async () => json({
    videos: videos.map((v) => ({ videoId: v.id, title: v.title, published: v.published, length: clock(v.duration), url: watchUrl(v.id) })),
  }));

  return server;
}
