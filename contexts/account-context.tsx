import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useGetAccountContext } from '@/services/api-hooks';
import {
  getActiveAccountKey,
  loadActiveAccountKey,
  PERSONAL_ACCOUNT_KEY,
  setActiveAccountKey,
} from '@/lib/active-account';
import type { AccountContextResponse } from '@/types/mobile-api';

type ActiveAccount = AccountContextResponse['active'];

type AccountContextValue = {
  context: AccountContextResponse | null;
  active: ActiveAccount;
  isBusiness: boolean;
  activeKey: string;
  isSwitching: boolean;
  switchAccount: (key: string) => Promise<void>;
  refetch: () => void;
};

const AccountContext = createContext<AccountContextValue | null>(null);

/**
 * Tracks which account (personal or a business) API requests are scoped to.
 * Switching rewrites the x-catcher-account header and refetches everything.
 */
export function AccountProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [ready, setReady] = useState(false);
  const [activeKey, setActiveKey] = useState(getActiveAccountKey());
  const [isSwitching, setIsSwitching] = useState(false);
  const query = useGetAccountContext();
  const context = query.data?.data ?? null;

  useEffect(() => {
    loadActiveAccountKey().then((key) => {
      setActiveKey(key);
      setReady(true);
    });
  }, []);

  // If the stored business is no longer available, the server falls back to
  // personal. Mirror that so the UI and the header agree.
  useEffect(() => {
    if (!context || query.isFetching || isSwitching) return;
    const serverKey = context.active.kind === 'business' ? context.active.businessId : PERSONAL_ACCOUNT_KEY;
    if (serverKey !== activeKey) {
      setActiveKey(serverKey);
      void setActiveAccountKey(serverKey);
    }
  }, [context, activeKey, query.isFetching, isSwitching]);

  const switchAccount = useCallback(
    async (key: string) => {
      if (key === activeKey) return;
      setIsSwitching(true);
      await setActiveAccountKey(key);
      setActiveKey(key);
      await queryClient.invalidateQueries();
      setIsSwitching(false);
    },
    [activeKey, queryClient]
  );

  const value = useMemo<AccountContextValue>(
    () => ({
      context,
      active: context?.active ?? { kind: 'personal' },
      isBusiness: context?.active.kind === 'business',
      activeKey,
      isSwitching,
      switchAccount,
      refetch: () => void query.refetch(),
    }),
    [context, activeKey, isSwitching, switchAccount, query]
  );

  if (!ready) return null;

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useActiveAccount() {
  const value = useContext(AccountContext);
  if (!value) throw new Error('useActiveAccount must be used inside AccountProvider');
  return value;
}
