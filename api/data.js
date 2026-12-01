import { kv } from '@vercel/kv';

const DATA_KEY = 'esut_department_data';

const defaultData = {
  news: [
    { id: 'news-default-1', title: 'Orientation Programme for New Students', date: '2026-10-15', category: 'Announcement', summary: 'Welcome ceremony scheduled for all newly admitted students.' },
    { id: 'news-default-2', title: 'Departmental Seminar Series', date: '2026-10-22', category: 'Seminar', summary: 'Recent advances in cognitive and behavioural psychology.' }
  ],
  events: [{ id: 'event-default-1', title: 'Faculty Research Workshop', date: '2026-11-10', expiryDate: '2026-11-10', venue: 'Faculty Hall', description: 'A workshop on academic writing and research practice.' }],
  courses: [
    { id: 'course-default-1', level: '100 Level', code: 'PSY 101', title: 'Introduction to Psychology', description: 'Foundation course on human behaviour and mental processes.' }
  ],
  staff: [],
  gallery: []
};

async function getData() {
  try {
    const data = await kv.get(DATA_KEY);
    if (data && typeof data === 'object') {
      return {
        news: Array.isArray(data.news) ? data.news : [],
        events: Array.isArray(data.events) ? data.events : [],
        courses: Array.isArray(data.courses) ? data.courses : [],
        staff: Array.isArray(data.staff) ? data.staff : defaultData.staff,
        gallery: Array.isArray(data.gallery) ? data.gallery : []
      };
    }
  } catch (error) {
    console.error('Shared data read error:', error);
  }
  return defaultData;
}

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (request.method === 'OPTIONS') return response.status(200).end();
  if (request.method !== 'GET') return response.status(405).json({ success: false, error: 'Read-only public endpoint' });

  try {
    return response.status(200).json({ success: true, data: await getData() });
  } catch (error) {
    return response.status(503).json({ success: false, error: 'Shared data unavailable' });
  }
}
