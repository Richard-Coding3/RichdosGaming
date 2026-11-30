import { getStore } from '@netlify/blobs';
import { getUser, verifyRequestOrigin } from '@netlify/identity';
import { randomUUID } from 'node:crypto';

const headers = { 'Cache-Control': 'no-store' };
const permitted = ['owner', 'admin', 'moderator', 'helper', 'judge'];

export default async function (request) {
  if (!['GET', 'POST'].includes(request.method)) return new Response('Method not allowed', { status: 405, headers });
  const actor = await getUser();
  if (!actor) return new Response('Sign in to your online account first.', { status: 401, headers });
  const roles = (actor.roles || []).map(role => role.toLowerCase());
  if (!roles.some(role => permitted.includes(role))) return new Response('Staff access required.', { status: 403, headers });

  if (request.method === 'POST') {
    try { verifyRequestOrigin(request); } catch { return new Response('Invalid request origin.', { status: 403, headers }); }
    if (!(request.headers.get('content-type') || '').toLowerCase().startsWith('application/json')) {
      return new Response('JSON required.', { status: 415, headers });
    }
    const text = await request.text();
    if (text.length > 2500) return new Response('Request is too long.', { status: 413, headers });
    let data;
    try { data = JSON.parse(text); } catch { return new Response('Invalid JSON.', { status: 400, headers }); }
    if (typeof data.message !== 'string' || !data.message.trim() || data.message.trim().length > 1500) {
      return new Response('Enter a request of up to 1500 characters.', { status: 400, headers });
    }
    try {
      const store = getStore('staff-requests');
      const createdAt = new Date().toISOString();
      const result = await store.setJSON(`${createdAt}-${randomUUID()}`, {
        message: data.message.trim(), createdAt, authorId: actor.id,
        authorName: typeof actor.name === 'string' && !actor.name.includes('@') ? actor.name : 'Staff member',
        roles
      }, { onlyIfNew: true });
      if (!result.modified) throw new Error('Request identifier already exists');
      return Response.json({ ok: true }, { status: 201, headers });
    } catch (error) {
      console.error('Unable to save staff request:', error);
      return new Response('Unable to save request. Please try again.', { status: 500, headers });
    }
  }

  if (!roles.some(role => ['owner', 'admin', 'moderator'].includes(role))) {
    return new Response('Only Owner, Admin and Moderator can review requests.', { status: 403, headers });
  }
  try {
    const store = getStore('staff-requests');
    const keys = [];
    for await (const page of store.list({ paginate: true })) {
      keys.push(...page.blobs.map(blob => blob.key));
    }
    const entries = await Promise.all(keys.sort().reverse().slice(0, 100).map(key => store.get(key, { type: 'json', consistency: 'strong' })));
    return Response.json({ requests: entries.filter(Boolean), limit: 100 }, { headers });
  } catch (error) {
    console.error('Unable to load staff requests:', error);
    return new Response('Unable to load requests. Please try again.', { status: 500, headers });
  }
}
