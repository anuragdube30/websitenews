import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApp } from '../server/app.js';

const app = createApp();

/**
 * Vercel rewrites `/sitemap.xml`, `/robots.txt`, and `/rss.xml` to `/api/index?path=...`.
 * Restore the original path so Express routes them identically to standalone server mode.
 */
export default function handler(req: IncomingMessage & { url?: string }, res: ServerResponse) {
  if (req.url && req.url.startsWith('/api/index')) {
    const parsed = new URL(req.url, 'http://localhost');
    const rewrittenPath = parsed.searchParams.get('path');
    if (rewrittenPath && rewrittenPath.startsWith('/')) {
      req.url = rewrittenPath;
    }
  }
  return app(req, res);
}
