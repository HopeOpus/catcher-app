import { useAuth as useClerkAuth, useUser as useClerkUser } from '@clerk/expo'
import React, { createContext, useContext, useEffect, useMemo, useState, useRef, useCallback } from 'react'
import { AppUserSnapshot, setClerkTokenGetter, setCurrentAuthUser } from '@/lib/auth-bridge'
import * as Linking from 'expo-linking'
import { attachReferralCode } from '@/services/api'
import { getOrCreateInstallId } from '@/lib/install-id'
import {
  clearPendingReferralCode as clearStoredPendingReferralCode,
  extractReferralCodeFromUrl,
  getPendingReferralCode,
  setPendingReferralCode as persistPendingReferralCode,
} from '@/lib/referrals'

interface SessionContextType {
  session: { id: string } | null
  user: AppUserSnapshot | null
  isLoading: boolean
  pendingReferralCode: string | null
  setPendingReferralCode: (value: string | null) => Promise<void>
  clearPendingReferralCode: () => Promise<void>
}

const SessionContext = createContext<SessionContextType>({
  session: null,
  user: null,
  isLoading: true,
  pendingReferralCode: null,
  setPendingReferralCode: async () => {},
  clearPendingReferralCode: async () => {},
})

export const SessionProvider = ({ children }: { children: React.ReactNode }) => {
  const { isLoaded, isSignedIn, sessionId, getToken } = useClerkAuth()
  const { user: clerkUser } = useClerkUser()
  const [pendingReferralCode, setPendingReferralCodeState] = useState<string | null>(null)

  const session = useMemo(
    () => (isSignedIn && sessionId ? { id: sessionId } : null),
    [isSignedIn, sessionId],
  )

  const user = useMemo<AppUserSnapshot | null>(() => {
    if (!clerkUser) {
      return null
    }

    const unsafeMetadata = (clerkUser.unsafeMetadata ?? {}) as Record<string, unknown>
    const publicMetadata = (clerkUser.publicMetadata ?? {}) as Record<string, unknown>
    const metadata = { ...publicMetadata, ...unsafeMetadata }
    const fullName =
      clerkUser.fullName?.trim() ||
      [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(' ').trim() ||
      null
    const email =
      clerkUser.primaryEmailAddress?.emailAddress ||
      clerkUser.emailAddresses?.[0]?.emailAddress ||
      null
    const phone =
      readMetadataString(metadata.phone) ||
      clerkUser.primaryPhoneNumber?.phoneNumber ||
      null
    const isEmailVerified =
      clerkUser.primaryEmailAddress?.verification?.status === 'verified'

    return {
      id: clerkUser.id,
      email,
      phone,
      created_at: toIsoString(clerkUser.createdAt),
      email_confirmed_at: isEmailVerified
        ? toIsoString(clerkUser.updatedAt) || toIsoString(clerkUser.createdAt) || new Date().toISOString()
        : null,
      image_url: clerkUser.imageUrl ?? null,
      user_metadata: {
        display_name: readMetadataString(metadata.display_name) || fullName,
        full_name: fullName,
        phone,
        nin: readMetadataString(metadata.nin),
        next_of_kin_email: readMetadataString(metadata.next_of_kin_email),
        next_of_kin_name: readMetadataString(metadata.next_of_kin_name),
        next_of_kin_phone: readMetadataString(metadata.next_of_kin_phone),
      },
    }
  }, [clerkUser])

  useEffect(() => {
    setClerkTokenGetter(async () => await getToken())

    return () => {
      setClerkTokenGetter(null)
    }
  }, [getToken])

  useEffect(() => {
    let mounted = true

    const syncInitialReferralCode = async () => {
      const storedCode = await getPendingReferralCode()
      if (mounted) {
        setPendingReferralCodeState(storedCode)
      }
    }

    void syncInitialReferralCode()

    const subscription = Linking.addEventListener('url', ({ url }) => {
      const referralCode = extractReferralCodeFromUrl(url)

      if (!referralCode) {
        return
      }

      void persistPendingReferralCode(referralCode).then((normalized) => {
        if (mounted) {
          setPendingReferralCodeState(normalized)
        }
      })
    })

    void Linking.getInitialURL().then((url) => {
      const referralCode = extractReferralCodeFromUrl(url)

      if (!referralCode) {
        return
      }

      void persistPendingReferralCode(referralCode).then((normalized) => {
        if (mounted) {
          setPendingReferralCodeState(normalized)
        }
      })
    })

    return () => {
      mounted = false
      subscription.remove()
    }
  }, [])

  useEffect(() => {
    setCurrentAuthUser(user)

    return () => {
      setCurrentAuthUser(null)
    }
  }, [user])

  useEffect(() => {
    if (!user?.id || !pendingReferralCode) {
      return
    }

    let cancelled = false

    const syncReferralAttachment = async () => {
      try {
        const deviceInstallId = await getOrCreateInstallId()
        const result = await attachReferralCode({
          referralCode: pendingReferralCode,
          deviceInstallId,
        })

        if (cancelled || result.error) {
          return
        }

        await clearStoredPendingReferralCode()
        if (!cancelled) {
          setPendingReferralCodeState(null)
        }
      } catch {
        // Keep the pending code for a later retry if the request fails transiently.
      }
    }

    void syncReferralAttachment()

    return () => {
      cancelled = true
    }
  }, [user?.id, pendingReferralCode])

  const setPendingReferralCode = useCallback(async (value: string | null) => {
    if (!value) {
      await clearStoredPendingReferralCode()
      setPendingReferralCodeState(null)
      return
    }

    const normalized = await persistPendingReferralCode(value)
    setPendingReferralCodeState(normalized)
  }, [])

  const clearReferralCode = useCallback(async () => {
    await clearStoredPendingReferralCode()
    setPendingReferralCodeState(null)
  }, [])

  const isLoading = !isLoaded

  const contextValue = useMemo(() => ({
    session,
    user,
    isLoading,
    pendingReferralCode,
    setPendingReferralCode,
    clearPendingReferralCode: clearReferralCode,
  }), [session, user, isLoading, pendingReferralCode, setPendingReferralCode, clearReferralCode])

  // The root LaunchGate shows the animated splash while Clerk loads.
  if (isLoading) return null


  return (
    <SessionContext.Provider value={contextValue}>
      {children}
    </SessionContext.Provider>
  )
}

function readMetadataString(value: unknown) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null
}

function toIsoString(value: Date | string | null | undefined) {
  if (!value) {
    return null
  }

  if (value instanceof Date) {
    return value.toISOString()
  }

  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString()
}

export const useSession = () => {
  const context = useContext(SessionContext)
  if (context === undefined) {
    throw new Error('useSession must be used within a SessionProvider')
  }
  return context
}

export const useAuth = () => {
  const { session, user, isLoading } = useSession()
  return { session, user, isLoading }
}

