import { kv } from '@vercel/kv';
import { randomBytes } from 'node:crypto';

const SESSION_TTL_SECONDS = 60 * 60 * 24;

function parseStored(value) {
  if (!value) return null;
  return typeof value === 'string' ? JSON.parse(value) : value;
}

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (request.method === 'OPTIONS') return response.status(204).end();
  if (request.method !== 'POST') return response.status(405).json({ success: false, error: 'Method not allowed' });

  const username = process.env.ADMIN_USERNAME;
  const password = process.env.ADMIN_PASSWORD;
  if (!username || !password || username === 'change-me' || password === 'change-me-to-a-long-random-password') {
    return response.status(503).json({ success: false, error: 'Admin credentials have not been configured in Vercel.' });
  }

  const body = request.body || {};
  try {
    if (body.action === 'login') {
      if (body.username !== username || body.password !== password) {
        return response.status(401).json({ success: false, error: 'Invalid username or password.' });
      }
      const token = randomBytes(32).toString('hex');
      const expiresAt = Date.now() + SESSION_TTL_SECONDS * 1000;
      await kv.set(`session:${token}`, JSON.stringify({ username, expiresAt }), { ex: SESSION_TTL_SECONDS });
      return response.status(200).json({ success: true, token, expiresAt });
    }

    const token = typeof body.token === 'string' ? body.token : '';
    if (body.action === 'verify' || body.action === 'logout') {
      if (body.action === 'logout') {
        if (token) await kv.del(`session:${token}`);
        return response.status(200).json({ success: true });
      }
      const session = parseStored(await kv.get(`session:${token}`));
      return response.status(200).json({ success: true, valid: !!session && session.username === username && session.expiresAt > Date.now() });
    }
    return response.status(400).json({ success: false, error: 'Invalid action' });
  } catch (error) {
    console.error('Authentication storage error:', error);
    return response.status(503).json({ success: false, error: 'Authentication storage is unavailable. Check Vercel KV connection.' });
  }
}
