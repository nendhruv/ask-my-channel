import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { createServer } from '@/lib/mcpServer';

// Stateless: every request gets its own server, so it runs on serverless hosts with no session store.
export async function POST(request: Request): Promise<Response> {
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await createServer().connect(transport);
  return transport.handleRequest(request);
}

const notAllowed = () => Response.json(
  { jsonrpc: '2.0', error: { code: -32000, message: 'This MCP server answers POST only.' }, id: null },
  { status: 405, headers: { Allow: 'POST' } },
);
export { notAllowed as GET, notAllowed as DELETE };
