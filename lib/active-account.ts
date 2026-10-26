import AsyncStorage from '@react-native-async-storage/async-storage';

// The backend reads this header to scope requests to a business the user
// belongs to (see account-scope.ts on the web). "personal" or no header means
// the user's own account.
export const ACTIVE_ACCOUNT_HEADER = 'x-catcher-account';
export const PERSONAL_ACCOUNT_KEY = 'personal';

const STORAGE_KEY = '@catcher/active_account';

let activeAccountKey: string = PERSONAL_ACCOUNT_KEY;

export function getActiveAccountKey() {
  return activeAccountKey;
}

export async function loadActiveAccountKey() {
  try {
    activeAccountKey = (await AsyncStorage.getItem(STORAGE_KEY)) || PERSONAL_ACCOUNT_KEY;
  } catch {
    activeAccountKey = PERSONAL_ACCOUNT_KEY;
  }
  return activeAccountKey;
}

export async function setActiveAccountKey(key: string) {
  activeAccountKey = key || PERSONAL_ACCOUNT_KEY;
  try {
    await AsyncStorage.setItem(STORAGE_KEY, activeAccountKey);
  } catch {
    // Non-fatal: the choice still applies for this session.
  }
}
