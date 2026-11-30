import { admin, getUser } from '@netlify/identity';

const headers = { 'Cache-Control': 'no-store' };

export default async function (request) {
  if (request.method !== 'GET') return new Response('Method not allowed', { status: 405, headers });
  const actor = await getUser();
  if (!actor) return new Response('Sign in to your online account first.', { status: 401, headers });
  const roles = (actor.roles || []).map(role => role.toLowerCase());
  if (!roles.some(role => ['owner', 'admin', 'moderator'].includes(role))) {
    return new Response('Staff access required.', { status: 403, headers });
  }
  const showEmails = roles.includes('owner') || roles.includes('admin');
  try {
    const users = await admin.listUsers({ page: 1, perPage: 100 });
    return Response.json({
      users: users.map(user => {
        const name = typeof user.name === 'string' && !user.name.includes('@') ? user.name : 'Unnamed player';
        return { name, roles: user.roles || [], ...(showEmails ? { email: user.email || '' } : {}) };
      }),
      limit: 100
    }, { headers });
  } catch (error) {
    console.error('Unable to load staff users:', error);
    return new Response('Unable to load online users. Check the Netlify function logs.', { status: 500, headers });
  }
}
