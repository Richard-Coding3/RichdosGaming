import {
  acceptInvite, getUser, handleAuthCallback, login, logout,
  requestPasswordRecovery, signup, updateUser
} from '@netlify/identity';

const status = document.getElementById('onlineAuthStatus');
const email = document.getElementById('onlineEmail');
const password = document.getElementById('onlinePassword');
const resetSection = document.getElementById('onlineSetPassword');
const newPassword = document.getElementById('onlineNewPassword');
const buttons = document.querySelectorAll('[data-online-auth]');
let invitationToken = null;
let passwordRecovery = false;
const secureOrigin = location.protocol === 'https:';
const ownerButton = document.getElementById('ownerOnlineUsers');

ownerButton.addEventListener('click', async () => {
  const ownerStatus = document.getElementById('ownerOnlineStatus');
  const list = document.getElementById('ownerOnlineList');
  ownerButton.disabled = true;
  list.replaceChildren();
  try {
    const response = await fetch('/.netlify/functions/owner-users', {
      credentials: 'same-origin',
      cache: 'no-store'
    });
    if (!response.ok) throw new Error(await response.text() || 'Unable to load online users.');
    const data = await response.json();
    for (const user of data.users) {
      const item = document.createElement('li');
      item.textContent = (user.email || 'Email unavailable') + ' — ' + (user.roles.join(', ') || 'No role');
      list.appendChild(item);
    }
    ownerStatus.textContent = data.users.length
      ? 'Showing up to the first ' + data.limit + ' online accounts.'
      : 'No online accounts found.';
  } catch (error) {
    console.error('Online owner tools failed:', error);
    ownerStatus.textContent = error instanceof Error ? error.message : 'Unable to load online users.';
  } finally {
    ownerButton.disabled = false;
  }
});

function showUser(user) {
  document.getElementById('onlineAuthUser').textContent = user
    ? 'Online account: ' + (user.email || 'signed in')
    : 'No online account signed in.';
  const roles = (user?.roles || []).map(role => String(role).toLowerCase());
  const priority = ['owner', 'admin', 'moderator', 'helper', 'judge'];
  const role = priority.find(value => roles.includes(value));
  document.getElementById('onlineRole').textContent = user
    ? ({ owner: 'Owner', admin: 'Admin', moderator: 'Moderator', helper: 'Helper', judge: 'Judge' }[role] || 'Player')
    : 'Signed out';
  document.getElementById('onlineRole').dataset.role = role || 'player';
  document.getElementById('profileOnlineRole').textContent = document.getElementById('onlineRole').textContent;
  document.getElementById('profileOnlineRole').dataset.role = role || 'player';
  const avatar = document.getElementById('profileHeroAvatar');
  const onlineOwner = roles.includes('owner');
  avatar.dataset.onlineOwner = String(onlineOwner);
  avatar.textContent = onlineOwner ? '👑' : (avatar.dataset.localAvatar || '🙂');
  avatar.setAttribute('aria-label', onlineOwner ? 'Online Owner crown avatar' : 'Local game profile avatar');
  document.getElementById('profileAvatarSource').textContent = onlineOwner
    ? 'Avatar: online Owner crown (your local game profile is separate)'
    : 'Avatar: local game profile';
  document.getElementById('onlineStaffTitle').textContent = role
    ? document.getElementById('onlineRole').textContent + ' online staff panel'
    : 'Online staff panel';
  document.getElementById('onlineStaffAccess').textContent = role
    ? 'Signed in with the ' + document.getElementById('onlineRole').textContent + ' online role.'
    : user
      ? 'This online account has no staff role. Roles are assigned in Netlify Identity.'
      : secureOrigin
        ? 'Sign in to your online staff account above to open your panel.'
        : 'Online staff panels require the HTTPS Netlify site; they are not available on a local or LAN page.';
  document.getElementById('onlineStaffControls').hidden = !role;
  document.getElementById('onlineOwnerTools').hidden = !roles.includes('owner');
  document.getElementById('staffUsersPanel').hidden = !roles.some(value => ['owner', 'admin', 'moderator'].includes(value));
  document.getElementById('staffLoadRequests').hidden = !roles.some(value => ['owner', 'admin', 'moderator'].includes(value));
  document.getElementById('staffUsersList').replaceChildren();
  document.getElementById('staffRequestList').replaceChildren();
  document.getElementById('staffUsersStatus').textContent = '';
  document.getElementById('staffRequestStatus').textContent = '';
  document.getElementById('ownerOnlineList').replaceChildren();
  document.getElementById('ownerOnlineStatus').textContent = '';
}

async function staffAction(button, statusId, action) {
  const result = document.getElementById(statusId);
  button.disabled = true;
  try { await action(result); }
  catch (error) {
    console.error('Staff action failed:', error);
    result.textContent = error instanceof Error ? error.message : 'Staff action failed.';
  } finally { button.disabled = false; }
}

async function staffFetch(path, options) {
  const response = await fetch(path, { credentials: 'same-origin', cache: 'no-store', ...options });
  if (!response.ok) throw new Error(await response.text() || 'Staff request failed.');
  return response.json();
}

document.getElementById('staffLoadUsers').addEventListener('click', event => staffAction(event.currentTarget, 'staffUsersStatus', async status => {
  const data = await staffFetch('/.netlify/functions/staff-users');
  const list = document.getElementById('staffUsersList');
  list.replaceChildren();
  data.users.forEach(user => {
    const item = document.createElement('li');
    item.textContent = user.name + (user.email ? ' (' + user.email + ')' : '') + ' — ' + (user.roles.join(', ') || 'Player');
    list.appendChild(item);
  });
  status.textContent = 'Showing up to the first ' + data.limit + ' registered accounts; presence is not tracked.';
}));

document.getElementById('staffSubmitRequest').addEventListener('click', event => staffAction(event.currentTarget, 'staffRequestStatus', async status => {
  const field = document.getElementById('staffRequestMessage');
  await staffFetch('/.netlify/functions/staff-requests', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: field.value })
  });
  field.value = '';
  status.textContent = 'Request saved for staff review.';
}));

document.getElementById('staffLoadRequests').addEventListener('click', event => staffAction(event.currentTarget, 'staffRequestStatus', async status => {
  const data = await staffFetch('/.netlify/functions/staff-requests');
  const list = document.getElementById('staffRequestList');
  list.replaceChildren();
  data.requests.forEach(request => {
    const item = document.createElement('li');
    item.textContent = request.createdAt + ' — ' + request.authorName + ': ' + request.message;
    list.appendChild(item);
  });
  status.textContent = data.requests.length ? 'Showing up to ' + data.limit + ' requests.' : 'No requests found.';
}));

function message(text) {
  status.textContent = text;
}

async function perform(action, onError) {
  buttons.forEach(button => { button.disabled = true; });
  try {
    await action();
  } catch (error) {
    console.error('Online account operation failed:', error);
    if (onError) onError();
    message(error instanceof Error ? error.message : 'Online account operation failed. Please try again.');
  } finally {
    buttons.forEach(button => { button.disabled = !secureOrigin; });
    password.value = '';
    newPassword.value = '';
  }
}

document.getElementById('onlineSignIn').addEventListener('click', () => perform(async () => {
  const user = await login(email.value.trim(), password.value);
  showUser(user);
  message('Signed in to your online account. Your local game profile is separate.');
}));

document.getElementById('onlineSignUp').addEventListener('click', () => perform(async () => {
  await signup(email.value.trim(), password.value);
  message('If registration is available, check your email for a confirmation link.');
}));

document.getElementById('onlineRecover').addEventListener('click', () => perform(async () => {
  await requestPasswordRecovery(email.value.trim());
  message('If the address is registered, check your email for a recovery link.');
}));

document.getElementById('onlineSignOut').addEventListener('click', () => perform(async () => {
  await logout();
  showUser(null);
  message('Signed out of your online account.');
}));

document.getElementById('onlineSavePassword').addEventListener('click', () => perform(async () => {
  if (newPassword.value.length < 8) {
    message('Choose a password with at least 8 characters.');
    return;
  }
  if (!invitationToken && !passwordRecovery) {
    message('Open a valid invitation or password recovery link first.');
    return;
  }
  const user = invitationToken
    ? await acceptInvite(invitationToken, newPassword.value)
    : await updateUser({ password: newPassword.value });
  invitationToken = null;
  passwordRecovery = false;
  resetSection.hidden = true;
  showUser(user);
  message('Password saved. You are signed in to your online account.');
}));

if (!secureOrigin) {
  buttons.forEach(button => { button.disabled = true; });
  showUser(null);
  message('Online sign-in requires the HTTPS Netlify site.');
} else perform(async () => {
  const result = await handleAuthCallback();
  if (result && result.type === 'invite' && result.token) {
    invitationToken = result.token;
    resetSection.hidden = false;
    message('Choose a password to accept your invitation.');
  } else if (result && result.type === 'recovery') {
    passwordRecovery = true;
    resetSection.hidden = false;
    showUser(result.user);
    message('Choose a new password to complete recovery.');
  } else if (result) {
    showUser(result.user);
    message('Your online account link was processed.');
  } else {
    showUser(await getUser());
  }
}, () => {
  showUser(null);
  document.getElementById('onlineAuthUser').textContent = 'Online account could not be checked.';
  document.getElementById('onlineRole').textContent = 'Unavailable';
  document.getElementById('profileOnlineRole').textContent = 'Unavailable';
  document.getElementById('onlineStaffAccess').textContent = 'Online staff access could not be checked. See the online account message above.';
});
