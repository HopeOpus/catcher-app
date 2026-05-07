import { useAuth as useClerkAuth, useUser as useClerkUser } from '@clerk/expo'
import { StatusBar } from 'expo-status-bar'
import React, { createContext, useContext, useEffect, useMemo, useState, useRef, useCallback } from 'react'
import { Animated, Easing, StyleSheet, View, Text } from 'react-native'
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

const logo = require('@/assets/images/catcher_app_icon.png')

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

const AnimatedSplash = () => {
  const scale = useRef(new Animated.Value(0)).current
  const opacity = useRef(new Animated.Value(0)).current
  const rotate = useRef(new Animated.Value(0)).current
  const pulse = useRef(new Animated.Value(0)).current

  useEffect(() => {
    // Hide native splash as soon as our custom splash mounts
    let mounted = true
    import('expo-splash-screen')
      .then(mod => {
        if (!mounted) return
        mod.hideAsync().catch(() => {})
      })
      .catch(() => {})
    return () => {
      mounted = false
    }
  }, [])

  useEffect(() => {
    // Intro animation
    Animated.parallel([
      Animated.timing(scale, {
        toValue: 1,
        duration: 800,
        easing: Easing.out(Easing.back(1.6)),
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 500,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(rotate, {
        toValue: 1,
        duration: 900,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(() => {
      // Subtle idle pulse
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, {
            toValue: 1,
            duration: 1100,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(pulse, {
            toValue: 0,
            duration: 1100,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
        ])
      )
      loop.start()
    })
  }, [scale, opacity, rotate, pulse])

  const rotateDeg = rotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['-8deg', '0deg'],
  })

  const pulseScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.12],
  })
  const pulseOpacity = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.15, 0.35],
  })

  return (
    <View style={styles.splashContainer}>
      <StatusBar style="dark" />
      <Animated.View
        style={[
          styles.pulseRing,
          {
            opacity: pulseOpacity,
            transform: [{ scale: pulseScale }],
          },
        ]}
      />
      <Animated.Image
        source={logo}
        style={[
          styles.logo,
          {
            opacity,
            transform: [{ scale }, { rotate: rotateDeg }],
          },
        ]}
        resizeMode="contain"
      />
      <Animated.Text style={[styles.brand, { opacity }]}>
        Catcher
      </Animated.Text>
      <Animated.Text style={[styles.tagline, { opacity }]}>
        Protects What Matters Most
      </Animated.Text>
      <Animated.Text style={[styles.subtagline, { opacity }]}>
        Choose To Be Safe
      </Animated.Text>
    </View>
  )
}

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

  // Keep native splash until JS is ready, then we hide it inside AnimatedSplash
  const [splash, setSplash] = useState<null | typeof import('expo-splash-screen')>(null)
  useEffect(() => {
    let mounted = true
    import('expo-splash-screen')
      .then(mod => {
        if (!mounted) return
        setSplash(mod)
        mod.preventAutoHideAsync().catch(() => {})
      })
      .catch(() => {})
    return () => {
      mounted = false
    }
  }, [])

  // Ensure native splash is hidden if still visible
  useEffect(() => {
    if (splash) splash.hideAsync().catch(() => {})
  }, [splash])

  if (isLoading) return <AnimatedSplash />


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

const styles = StyleSheet.create({
  splashContainer: {
    flex: 1,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 140,
    height: 140,
  },
  brand: {
    marginTop: 16,
    fontSize: 22,
    fontWeight: '600',
    letterSpacing: 1.1,
    color: '#027d96',
  },
  tagline: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: '500',
    letterSpacing: 0.5,
    color: '#666666',
  },
  subtagline: {
    marginTop: 4,
    fontSize: 12,
    fontWeight: '400',
    letterSpacing: 0.3,
    color: '#888888',
  },
  pulseRing: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
  },
})


