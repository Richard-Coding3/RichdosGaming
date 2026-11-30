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
}

function message(text) {
  status.textContent = text;
}

async function perform(action) {
  buttons.forEach(button => { button.disabled = true; });
  try {
    await action();
  } catch (error) {
    console.error('Online account operation failed:', error);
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
});
