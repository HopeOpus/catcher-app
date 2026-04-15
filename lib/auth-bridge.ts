import { getClerkInstance } from '@clerk/expo';

export type AppUserMetadata = {
  display_name?: string | null;
  full_name?: string | null;
  phone?: string | null;
  nin?: string | null;
  next_of_kin_email?: string | null;
  next_of_kin_name?: string | null;
  next_of_kin_phone?: string | null;
};

export type AppUserSnapshot = {
  id: string;
  email: string | null;
  phone: string | null;
  created_at: string | null;
  email_confirmed_at: string | null;
  image_url?: string | null;
  user_metadata: AppUserMetadata;
};

type TokenGetter = () => Promise<string | null>;

let tokenGetter: TokenGetter | null = null;
let currentUser: AppUserSnapshot | null = null;

export function setClerkTokenGetter(getter: TokenGetter | null) {
  tokenGetter = getter;
}

export async function getClerkToken() {
  try {
    const clerkInstance = getClerkInstance();
    const sessionToken = await clerkInstance.session?.getToken();

    if (sessionToken) {
      return sessionToken;
    }
  } catch {
    // Fall back to the injected getter below for cases where Clerk isn't ready yet.
  }

  if (!tokenGetter) {
    return null;
  }

  try {
    return await tokenGetter();
  } catch {
    return null;
  }
}

export async function refreshClerkToken() {
  try {
    const clerkInstance = getClerkInstance();
    const sessionToken = await clerkInstance.session?.getToken({ skipCache: true } as any);

    if (sessionToken) {
      return sessionToken;
    }
  } catch {
    // Fall back to the injected getter below for cases where Clerk isn't ready yet.
  }

  if (!tokenGetter) {
    return null;
  }

  try {
    return await tokenGetter();
  } catch {
    return null;
  }
}

export function setCurrentAuthUser(user: AppUserSnapshot | null) {
  currentUser = user;
}

export function getCurrentAuthUser() {
  return currentUser;
}
