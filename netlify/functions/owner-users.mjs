import { admin, getUser } from '@netlify/identity';

const headers = { 'Cache-Control': 'no-store' };

export default async function (request) {
  if (request.method !== 'GET') {
    return new Response('Method not allowed', { status: 405, headers: { ...headers, Allow: 'GET' } });
  }

  const user = await getUser();
  if (!user) return new Response('Sign in to your online account first.', { status: 401, headers });
  if (!user.roles?.some(role => role.toLowerCase() === 'owner')) {
    return new Response('This account does not have the Owner role.', { status: 403, headers });
  }

  try {
    const users = await admin.listUsers({ page: 1, perPage: 100 });
    return Response.json({
      users: users.map(({ email, roles }) => ({ email: email || '', roles: roles || [] })),
      page: 1,
      limit: 100
    }, { headers });
  } catch (error) {
    console.error('Unable to load Identity users:', error);
    return new Response('Unable to load online users. Check the Netlify function logs.', { status: 500, headers });
  }
}
