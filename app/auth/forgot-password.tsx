import { View, Text, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView, TouchableWithoutFeedback, Keyboard } from 'react-native'
import React, { useState, useEffect } from 'react'
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
  withSequence,
  withRepeat,
  Easing,
  FadeIn,
  FadeInDown,
} from 'react-native-reanimated'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { useThemedColors } from '@/hooks/useThemedColors'
import { router } from 'expo-router'
import { useRequestPasswordResetOTP } from '@/services/auth-hooks'
import { BlurView } from 'expo-blur'
import { LinearGradient } from 'expo-linear-gradient'

const ForgotPassword = () => {
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const { theme, colors } = useThemedColors()
  const { mutateAsync: requestReset, isPending } = useRequestPasswordResetOTP()

  // Animation values
  const fadeIn = useSharedValue(0)
  const slideUp = useSharedValue(50)
  const iconScale = useSharedValue(0.8)
  const formScale = useSharedValue(0.95)
  const shake = useSharedValue(0)
  const spinner = useSharedValue(0)
  const successScale = useSharedValue(0)

  useEffect(() => {
    fadeIn.value = withTiming(1, { duration: 800 })
    slideUp.value = withTiming(0, { duration: 600 })
    iconScale.value = withDelay(200, withSpring(1, { damping: 15, stiffness: 200 }))
    formScale.value = withDelay(400, withSpring(1, { damping: 12, stiffness: 150 }))
  }, [fadeIn, formScale, iconScale, slideUp])

  useEffect(() => {
    if (success) {
      successScale.value = withSpring(1, { damping: 12, stiffness: 150 })
    }
  }, [success, successScale])

  const containerStyle = useAnimatedStyle(() => ({
    opacity: fadeIn.value,
    transform: [{ translateY: slideUp.value }]
  }))

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: iconScale.value }]
  }))

  const formStyle = useAnimatedStyle(() => ({
    transform: [{ scale: formScale.value }]
  }))

  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shake.value }]
  }))

  const spinnerStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spinner.value}deg` }]
  }))

  const successStyle = useAnimatedStyle(() => ({
    transform: [{ scale: successScale.value }],
    opacity: successScale.value,
  }))

  const triggerShake = () => {
    shake.value = 0
    shake.value = withSequence(
      withTiming(-8, { duration: 50 }),
      withTiming(8, { duration: 50 }),
      withTiming(-6, { duration: 40 }),
      withTiming(6, { duration: 40 }),
      withTiming(0, { duration: 40 })
    )
  }

  useEffect(() => {
    if (isPending) {
      spinner.value = withRepeat(withTiming(360, { duration: 900, easing: Easing.linear }), -1, false)
    } else {
      spinner.value = 0
    }
  }, [isPending, spinner])

  const validateEmail = (): boolean => {
    if (!email.trim()) {
      setError('Please enter your email address')
      return false
    }
    if (!/\S+@\S+\.\S+/.test(email)) {
      setError('Please enter a valid email address')
      return false
    }
    return true
  }

  const handleSubmit = async () => {
    setError(null)

    if (!validateEmail()) {
      triggerShake()
      return
    }

    try {
      await requestReset(email.trim().toLowerCase())
      setSuccess(true)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to send reset code. Please try again.'
      setError(message)
      triggerShake()
    }
  }

  const handleInputChange = (text: string) => {
    setEmail(text)
    if (error) setError(null)
  }

  if (success) {
    return (
      <SafeAreaView className={`flex-1 ${theme} bg-background`}>
        <View className="flex-1 px-6 justify-center items-center">
          <Animated.View style={successStyle} className="items-center">
            {/* Success Icon with Gradient Background */}
            <View className="mb-8">
              <LinearGradient
                colors={['#10b981', '#059669']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                className="w-24 h-24 rounded-full items-center justify-center"
                style={{ width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center' }}
              >
                <Ionicons name="checkmark" size={48} color="#ffffff" />
              </LinearGradient>
            </View>

            <Text className="text-2xl font-bold text-foreground mb-3 text-center">
              Check Your Email
            </Text>
            <Text className="text-base text-muted-foreground text-center leading-6 mb-8 px-4">
              {"We've sent a password reset code to"}{'\n'}
              <Text className="text-foreground font-medium">{email}</Text>
            </Text>

            {/* Info Card */}
            <View className="w-full rounded-2xl border border-border/40 bg-card/80 p-5 mb-8 overflow-hidden">
              <BlurView intensity={20} tint={theme === 'dark' ? 'dark' : 'light'} className="absolute inset-0" />
              <View className="flex-row items-start w-full">
                <View className="w-10 h-10 rounded-full bg-primary/10 items-center justify-center mr-3">
                  <Ionicons name="information-circle" size={20} color={colors.primary} />
                </View>
                <View className="flex-1">
                  <Text className="text-sm font-medium text-foreground mb-1">
                    {"Didn't receive the code?"}
                  </Text>
                  <Text className="text-xs text-muted-foreground leading-5">
                    Check your spam folder or try again with a different email address.
                  </Text>
                </View>
              </View>
            </View>

            {/* Actions */}
            <TouchableOpacity
              onPress={() => router.push(`/auth/reset-password?email=${email}`)}
              className="w-full bg-primary rounded-xl h-14 justify-center items-center mb-4 px-4"
            >
              <Text className="text-base font-semibold text-primary-foreground">
                Enter Reset Code
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setSuccess(false)
                setEmail('')
                successScale.value = 0
              }}
              className="w-full rounded-xl h-14 justify-center items-center border border-border px-4"
            >
              <Text className="text-base font-medium text-foreground">
                Try Different Email
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => router.back()}
              className="mt-6"
            >
              <Text className="text-sm text-primary font-medium">
                Back to Sign In
              </Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView className={`flex-1 ${theme} bg-background`}>
      <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
        <ScrollView
          className="flex-1 bg-background"
          contentContainerClassName='justify-center flex min-h-[90vh]'
          keyboardShouldPersistTaps="handled"
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            className="flex-1"
          >
            {/* Back Button */}
            <Animated.View
              entering={FadeIn.delay(200)}
              className="absolute top-4 left-4 z-10"
            >
              <TouchableOpacity
                onPress={() => router.back()}
                className="w-11 h-11 rounded-full bg-card/80 border border-border/40 items-center justify-center"
              >
                <Ionicons name="arrow-back" size={20} color={colors.foreground} />
              </TouchableOpacity>
            </Animated.View>

            <Animated.View
              style={[containerStyle, shakeStyle]}
              className="flex-1 px-6 justify-center"
            >
              {/* Icon Section with Gradient */}
              <Animated.View style={iconStyle} className="items-center mb-10">
                <View className="relative mb-6">
                  <LinearGradient
                    colors={theme === 'dark'
                      ? ['rgba(99, 102, 241, 0.2)', 'rgba(139, 92, 246, 0.1)']
                      : ['rgba(99, 102, 241, 0.15)', 'rgba(139, 92, 246, 0.08)']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    className="w-24 h-24 rounded-full items-center justify-center"
                    style={{ width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center' }}
                  >
                    <View className="w-20 h-20 rounded-full bg-card border border-border/60 items-center justify-center">
                      <Ionicons name="key-outline" size={36} color={colors.primary} />
                    </View>
                  </LinearGradient>
                </View>

                <Text className="text-3xl font-bold text-foreground mb-3 tracking-tight text-center">
                  Forgot Password?
                </Text>
                <Text className="text-base text-muted-foreground text-center leading-6 px-4">
                  {"No worries! Enter your email and we'll send you a reset code."}
                </Text>
              </Animated.View>

              {/* Form Section */}
              <Animated.View style={formStyle}>
                {/* Email Input */}
                <Animated.View
                  entering={FadeInDown.delay(300).springify()}
                  className="mb-5"
                >
                  <Text className="text-sm font-semibold text-foreground mb-2">
                    Email Address
                  </Text>
                  <View className="relative">
                    <View
                      className={`rounded-2xl flex-row items-center px-4 py-4 border bg-card/50 ${
                        error ? 'border-destructive/60' : 'border-border/60'
                      }`}
                    >
                      <View className="w-10 h-10 rounded-xl bg-primary/10 items-center justify-center mr-3">
                        <Ionicons name="mail-outline" size={20} color={colors.primary} />
                      </View>
                      <TextInput
                        value={email}
                        onChangeText={handleInputChange}
                        placeholder="Enter your email"
                        placeholderTextColor={colors.mutedForeground}
                        keyboardType="email-address"
                        autoCapitalize="none"
                        autoCorrect={false}
                        autoComplete="email"
                        className="flex-1 text-base text-foreground"
                      />
                    </View>
                  </View>
                  {error && (
                    <Animated.View
                      entering={FadeIn}
                      className="flex-row items-center mt-2 ml-1"
                    >
                      <Ionicons name="alert-circle" size={14} color={colors.destructive} />
                      <Text className="text-xs text-destructive ml-1">
                        {error}
                      </Text>
                    </Animated.View>
                  )}
                </Animated.View>

                {/* Submit Button */}
                <Animated.View entering={FadeInDown.delay(400).springify()}>
                  <TouchableOpacity
                    onPress={handleSubmit}
                    disabled={isPending}
                    className="overflow-hidden rounded-2xl"
                    activeOpacity={0.8}
                  >
                    <LinearGradient
                      colors={isPending
                        ? ['#6366f1', '#8b5cf6']
                        : ['#6366f1', '#8b5cf6']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      className={`h-14 justify-center items-center flex-row ${isPending ? 'opacity-70' : ''}`}
                      style={{ height: 56, justifyContent: 'center', alignItems: 'center', flexDirection: 'row' }}
                    >
                      {isPending && (
                        <Animated.View
                          className="w-5 h-5 border-2 border-white border-t-transparent rounded-full mr-3"
                          style={spinnerStyle}
                        />
                      )}
                      <Text className="text-base font-semibold text-white">
                        {isPending ? 'Sending...' : 'Send Reset Code'}
                      </Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </Animated.View>

                {/* Security Note */}
                <Animated.View
                  entering={FadeInDown.delay(500).springify()}
                  className="mt-6 rounded-2xl border border-border/30 bg-muted/20 p-4"
                >
                  <View className="flex-row items-center">
                    <Ionicons name="shield-checkmark-outline" size={18} color={colors.mutedForeground} />
                    <Text className="text-xs text-muted-foreground ml-2 flex-1 leading-4">
                      {"For security, the reset code will expire soon. Make sure to check your spam folder."}
                    </Text>
                  </View>
                </Animated.View>
              </Animated.View>

              {/* Back to Sign In */}
              <Animated.View
                entering={FadeIn.delay(600)}
                className="flex-row justify-center items-center mt-10"
              >
                <Text className="text-sm text-muted-foreground">
                  Remember your password?{' '}
                </Text>
                <TouchableOpacity onPress={() => router.push('/auth/login')}>
                  <Text className="text-sm text-primary font-semibold">
                    Sign In
                  </Text>
                </TouchableOpacity>
              </Animated.View>
            </Animated.View>
          </KeyboardAvoidingView>
        </ScrollView>
      </TouchableWithoutFeedback>
    </SafeAreaView>
  )
}

export default ForgotPassword
