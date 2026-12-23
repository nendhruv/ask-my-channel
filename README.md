# Ask my channel

Ask a YouTube channel a question and get the answer with the exact second it was said. Click a timestamp and the video plays from there.

The answers run on each visitor's own AI account through [AI Connect](https://github.com/tensorpass/aiconnect), so the creator pays nothing per question and the site holds no provider key.

## How it works

1. `scripts/fetch-captions.sh` downloads the channel's captions with [yt-dlp](https://github.com/yt-dlp/yt-dlp).
2. `scripts/build-library.mjs` cuts them into passages of about 30 seconds and fixes names the captions misheard.
3. `/api/mcp` serves three read-only tools: `search_videos`, `get_transcript_section` and `list_videos`.
4. The visitor's model calls the tools from the page and answers with links to the moments. The page turns the moments the answer cites into cards and marks them on each video's strip.

Search is BM25 in memory. A channel this size has a few hundred passages, so it needs no vector database and no embedding key. It matches words, not meaning, so the model is told to try other words when a search misses.

## Run it

Needs Node 20.9 or later.

```bash
npm install
npm run dev        # http://localhost:4610
```

To chat, connect an account with AI Wallet or sign in with OpenRouter. With a TensorPass site key, visitors also get a few free answers with no sign in:

```bash
cp .env.example .env.local   # then set NEXT_PUBLIC_TENSORPASS_SITE_KEY
```

Free answers go to free models whose providers may train on them. Only public transcripts and the visitor's question are sent.

## Use your own channel

1. Edit `channel.config.json`: the name, the handle, the URL and your own `corrections`.
2. Run `npm run captions && npm run index`.
3. Change `SUGGESTIONS` in `components/AskChannel.tsx`, and the video ids in `tests/search.test.ts`.

## Tests

```bash
npm test                              # search and moments
npm run build && npm run test:e2e     # the page, on desktop and phone
```

The browser tests simulate the model only. The MCP server, the tool loop and the SDK's link guard are the real ones.

## Limits

- The transcripts are automatic captions, so names and numbers can be wrong. The page says so, and every answer links to the moment.
- New videos appear after you run the two scripts again and redeploy.

## Licence

The code is MIT. The transcripts in `data/` belong to the channel's owner.
