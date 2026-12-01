import { kv } from '@vercel/kv';

const DATA_KEY = 'esut_department_data';
const COLLECTIONS = ['news', 'events', 'courses', 'staff', 'gallery'];
const MAX_BYTES = 3_500_000;

function parseStored(value) {
  if (!value) return null;
  return typeof value === 'string' ? JSON.parse(value) : value;
}

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (request.method === 'OPTIONS') return response.status(204).end();
  if (request.method !== 'POST') return response.status(405).json({ success: false, error: 'Method not allowed' });

  const token = (request.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token || token.length > 200) return response.status(401).json({ success: false, error: 'Please sign in again to publish changes.' });

  try {
    const username = process.env.ADMIN_USERNAME;
    const sessionValue = await kv.get(`session:${token}`);
    const session = parseStored(sessionValue);
    if (!username || !session || session.username !== username || !Number.isFinite(session.expiresAt) || session.expiresAt <= Date.now()) {
      return response.status(401).json({ success: false, error: 'Your admin session has expired. Please sign in again.' });
    }

    const data = request.body && request.body.data;
    if (!data || typeof data !== 'object' || Array.isArray(data) || COLLECTIONS.some(key => !Array.isArray(data[key]))) {
      return response.status(400).json({ success: false, error: 'Invalid website content data.' });
    }
    if (Buffer.byteLength(JSON.stringify(data), 'utf8') > MAX_BYTES) {
      return response.status(413).json({ success: false, error: 'Content is too large to save. Please use smaller images.' });
    }
    await kv.set(DATA_KEY, data);
    return response.status(200).json({ success: true });
  } catch (error) {
    console.error('Content save error:', error);
    return response.status(503).json({ success: false, error: 'Shared storage is unavailable. Check Vercel KV connection.' });
  }
}
