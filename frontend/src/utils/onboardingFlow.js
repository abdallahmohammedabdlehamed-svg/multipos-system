const COMPLETED_USERS_KEY = 'multipos_completed_users';

function normalizeUserKey(user) {
  if (!user) return null;
  const raw = user.id ?? user.email ?? '';
  return String(raw).trim().toLowerCase() || null;
}

function readCompletedMap() {
  try {
    return JSON.parse(localStorage.getItem(COMPLETED_USERS_KEY) || '{}');
  } catch {
    return {};
  }
}

export function setOnboardingCompleted(user, completed = true) {
  const key = normalizeUserKey(user);
  if (!key) return;
  const currentMap = readCompletedMap();
  currentMap[key] = Boolean(completed);
  localStorage.setItem(COMPLETED_USERS_KEY, JSON.stringify(currentMap));
}

export function isOnboardingCompleted(user, store = null) {
  const step = Number(store?.onboarding_step ?? user?.onboarding_step ?? 0);
  if (step >= 4) {
    return true;
  }

  const key = normalizeUserKey(user);
  if (!key) return false;
  const currentMap = readCompletedMap();
  return Boolean(currentMap[key]);
}

export function getPostLoginTarget(user, store = null) {
  return isOnboardingCompleted(user, store) ? '/pos' : '/setup-store';
}