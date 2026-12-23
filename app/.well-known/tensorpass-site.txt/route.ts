export const dynamic = 'force-static';

// Proves to TensorPass that this domain owns the site key.
export function GET() {
  const key = process.env.NEXT_PUBLIC_TENSORPASS_SITE_KEY;
  return key ? new Response(`tensorpass-key=${key}\n`) : new Response('No site key set\n', { status: 404 });
}
