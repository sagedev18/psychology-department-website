import { kv } from '@vercel/kv';

const DATA_KEY = 'esut_department_data';
const COLLECTIONS = ['news', 'events', 'courses', 'staff', 'gallery'];
const MAX_BYTES = 3_500_000;

function normalize(data) {
  const result = data && typeof data === 'object' ? JSON.parse(JSON.stringify(data)) : {};
  for (const key of COLLECTIONS) if (!Array.isArray(result[key])) result[key] = [];
  return result;
}

async function requireSession(request) {
    const authorization = request.headers.authorization || '';
    const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
    if (!token) throw new Error('Sign in again before publishing changes.');
    const value = await kv.get(`session:${token}`);
    const session = typeof value === 'string' ? JSON.parse(value) : value;
    if (!session || session.expiresAt <= Date.now()) {
        if (token) await kv.del(`session:${token}`);
        throw new Error('Your admin session has expired. Please sign in again.');
    }
    return session;
}

export default async function handler(request, response) {
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    response.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (request.method === 'OPTIONS') return response.status(204).end();
    if (request.method !== 'POST') return response.status(405).json({ success: false, error: 'Method not allowed' });

    try {
        await requireSession(request);

        const body = request.body || {};
        const data = normalize(body.data);
        const serialized = JSON.stringify(data);
        if (Buffer.byteLength(serialized, 'utf8') > MAX_BYTES) {
            return response.status(413).json({ success: false, error: 'Content is too large to save. Please use smaller images.' });
        }

        await kv.set(DATA_KEY, serialized);
        return response.status(200).json({ success: true });
    } catch (error) {
        console.error('Save error:', error);
        return response.status(503).json({ success: false, error: error.message || 'Save failed. Please sign in again and try again.' });
    }
}