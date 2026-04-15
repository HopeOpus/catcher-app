import { View, Text, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView, TouchableWithoutFeedback, Keyboard } from 'react-native'
import React, { useState, useEffect, useRef } from 'react'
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
import { router, useLocalSearchParams } from 'expo-router'
import { useValidateResetPasswordOTP, useUpdateAuthUser } from '@/services/auth-hooks'
import { LinearGradient } from 'expo-linear-gradient'

const OTP_LENGTH = 6

const ResetPassword = () => {
  const params = useLocalSearchParams<{ email?: string }>()
  const [email, setEmail] = useState(params.email || '')
  const [otp, setOtp] = useState<string[]>(new Array(OTP_LENGTH).fill(''))
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [step, setStep] = useState<'otp' | 'password'>('otp')
  const [success, setSuccess] = useState(false)

  const otpRefs = useRef<(TextInput | null)[]>([])

  const { theme, colors } = useThemedColors()
  const { mutateAsync: validateOTP, isPending: isValidating } = useValidateResetPasswordOTP()
  const { mutateAsync: updatePassword, isPending: isUpdating } = useUpdateAuthUser()

  const isPending = isValidating || isUpdating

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

  // Update email when params change (coming from forgot-password screen)
  useEffect(() => {
    if (params.email && !email) {
      setEmail(params.email)
    }
  }, [email, params.email])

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

  const handleOtpChange = (value: string, index: number) => {
    if (error) setError(null)

    // Handle paste
    if (value.length > 1) {
      const pastedCode = value.slice(0, OTP_LENGTH).split('')
      const newOtp = [...otp]
      pastedCode.forEach((char, i) => {
        if (index + i < OTP_LENGTH) {
          newOtp[index + i] = char
        }
      })
      setOtp(newOtp)
      // Focus last filled input or next empty
      const lastIndex = Math.min(index + pastedCode.length, OTP_LENGTH - 1)
      otpRefs.current[lastIndex]?.focus()
      return
    }

    const newOtp = [...otp]
    newOtp[index] = value
    setOtp(newOtp)

    // Auto-focus next input
    if (value && index < OTP_LENGTH - 1) {
      otpRefs.current[index + 1]?.focus()
    }
  }

  const handleOtpKeyPress = (key: string, index: number) => {
    if (key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus()
    }
  }

  const validateOtpStep = (): boolean => {
    if (!email.trim()) {
      setError('Please enter your email address')
      return false
    }
    if (!/\S+@\S+\.\S+/.test(email)) {
      setError('Please enter a valid email address')
      return false
    }
    const otpCode = otp.join('')
    if (otpCode.length !== OTP_LENGTH) {
      setError('Please enter the complete 6-digit code')
      return false
    }
    return true
  }

  const validatePasswordStep = (): boolean => {
    if (!newPassword) {
      setError('Please enter a new password')
      return false
    }
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters')
      return false
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match')
      return false
    }
    return true
  }

  const handleVerifyOTP = async () => {
    setError(null)

    if (!validateOtpStep()) {
      triggerShake()
      return
    }

    try {
      const result = await validateOTP({
        token: otp.join(''),
        email: email.trim().toLowerCase()
      })

      if (result.error) {
        throw new Error(result.error.message || 'Invalid or expired code')
      }

      setStep('password')
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Invalid or expired code. Please try again.'
      setError(message)
      triggerShake()
    }
  }

  const handleUpdatePassword = async () => {
    setError(null)

    if (!validatePasswordStep()) {
      triggerShake()
      return
    }

    try {
      const result = await updatePassword({ password: newPassword })

      if ((result as any)?.error) {
        throw new Error((result as any).error.message || 'Failed to update password')
      }

      setSuccess(true)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update password. Please try again.'
      setError(message)
      triggerShake()
    }
  }

  if (success) {
    return (
      <SafeAreaView className={`flex-1 ${theme} bg-background`}>
        <View className="flex-1 px-6 justify-center items-center">
          <Animated.View style={successStyle} className="items-center">
            {/* Success Icon with Gradient */}
            <View className="mb-8">
              <LinearGradient
                colors={['#10b981', '#059669']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{ width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center' }}
              >
                <Ionicons name="checkmark" size={48} color="#ffffff" />
              </LinearGradient>
            </View>

            <Text className="text-2xl font-bold text-foreground mb-3 text-center">
              Password Updated!
            </Text>
            <Text className="text-base text-muted-foreground text-center leading-6 mb-8 px-4">
              Your password has been successfully changed. You can now sign in with your new password.
            </Text>

            <TouchableOpacity
              onPress={() => router.replace('/auth/login')}
              className="w-full overflow-hidden rounded-2xl px-4"
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={['#6366f1', '#8b5cf6']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={{ height: 56, justifyContent: 'center', alignItems: 'center', padding: 4 }}
              >
                <Text className="text-base font-semibold text-white">
                  Sign In Now
                </Text>
              </LinearGradient>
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
                onPress={() => step === 'password' ? setStep('otp') : router.back()}
                className="w-11 h-11 rounded-full bg-card/80 border border-border/40 items-center justify-center"
              >
                <Ionicons name="arrow-back" size={20} color={colors.foreground} />
              </TouchableOpacity>
            </Animated.View>

            <Animated.View
              style={[containerStyle, shakeStyle]}
              className="flex-1 px-6 justify-center"
            >
              {/* Icon Section */}
              <Animated.View style={iconStyle} className="items-center mb-8">
                <View className="relative mb-6">
                  <LinearGradient
                    colors={theme === 'dark'
                      ? ['rgba(99, 102, 241, 0.2)', 'rgba(139, 92, 246, 0.1)']
                      : ['rgba(99, 102, 241, 0.15)', 'rgba(139, 92, 246, 0.08)']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={{ width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center' }}
                  >
                    <View className="w-20 h-20 rounded-full bg-card border border-border/60 items-center justify-center">
                      <Ionicons
                        name={step === 'otp' ? 'keypad-outline' : 'lock-closed-outline'}
                        size={36}
                        color={colors.primary}
                      />
                    </View>
                  </LinearGradient>
                </View>

                <Text className="text-3xl font-bold text-foreground mb-3 tracking-tight text-center">
                  {step === 'otp' ? 'Enter Reset Code' : 'New Password'}
                </Text>
                <Text className="text-base text-muted-foreground text-center leading-6 px-4">
                  {step === 'otp'
                    ? 'Enter the 6-digit code we sent to your email'
                    : 'Create a strong password for your account'}
                </Text>
              </Animated.View>

              {/* Form Section */}
              <Animated.View style={formStyle}>
                {step === 'otp' ? (
                  <>
                    {/* Email Input */}
                    <Animated.View
                      entering={FadeInDown.delay(300).springify()}
                      className="mb-5"
                    >
                      <View className="flex-row items-center justify-between mb-2">
                        <Text className="text-sm font-semibold text-foreground">
                          Email Address
                        </Text>
                        {params.email && (
                          <View className="px-2 py-0.5 rounded-full bg-primary/10">
                            <Text className="text-[10px] text-primary font-medium">Pre-filled</Text>
                          </View>
                        )}
                      </View>
                      <View
                        className={`rounded-2xl flex-row items-center px-4 py-4 border bg-card/50 ${
                          error?.includes('email') ? 'border-destructive/60' : params.email ? 'border-primary/30' : 'border-border/60'
                        }`}
                      >
                        <View className="w-10 h-10 rounded-xl bg-primary/10 items-center justify-center mr-3">
                          <Ionicons name="mail-outline" size={20} color={colors.primary} />
                        </View>
                        <TextInput
                          value={email}
                          onChangeText={(text) => {
                            setEmail(text)
                            if (error) setError(null)
                          }}
                          placeholder="Enter your email"
                          placeholderTextColor={colors.mutedForeground}
                          keyboardType="email-address"
                          autoCapitalize="none"
                          autoCorrect={false}
                          editable={!params.email}
                          className={`flex-1 text-base ${params.email ? 'text-foreground/80' : 'text-foreground'}`}
                        />
                        {params.email && (
                          <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
                        )}
                      </View>
                      {!params.email && (
                        <Text className="text-[11px] text-muted-foreground mt-1.5 ml-1">
                          Enter the email address you used to request the reset code
                        </Text>
                      )}
                    </Animated.View>

                    {/* OTP Input */}
                    <Animated.View
                      entering={FadeInDown.delay(400).springify()}
                      className="mb-5"
                    >
                      <Text className="text-sm font-semibold text-foreground mb-3">
                        Verification Code
                      </Text>
                      <View className="flex-row justify-between gap-2">
                        {otp.map((digit, index) => (
                          <View
                            key={index}
                            className={`flex-1 aspect-square max-w-14 rounded-xl border bg-card/50 items-center justify-center ${
                              digit ? 'border-primary/60' : 'border-border/60'
                            }`}
                          >
                            <TextInput
                              ref={(ref) => (otpRefs.current[index] = ref) as any}
                              value={digit}
                              onChangeText={(text) => handleOtpChange(text.replace(/[^0-9]/g, ''), index)}
                              onKeyPress={({ nativeEvent }) => handleOtpKeyPress(nativeEvent.key, index)}
                              keyboardType="number-pad"
                              maxLength={index === 0 ? OTP_LENGTH : 1}
                              className="w-full h-full text-center text-2xl font-bold text-foreground"
                              selectTextOnFocus
                            />
                          </View>
                        ))}
                      </View>
                    </Animated.View>
                  </>
                ) : (
                  <>
                    {/* New Password Input */}
                    <Animated.View
                      entering={FadeInDown.delay(300).springify()}
                      className="mb-4"
                    >
                      <Text className="text-sm font-semibold text-foreground mb-2">
                        New Password
                      </Text>
                      <View
                        className={`rounded-2xl flex-row items-center px-4 py-4 border bg-card/50 ${
                          error?.includes('Password') && error?.includes('6') ? 'border-destructive/60' : 'border-border/60'
                        }`}
                      >
                        <View className="w-10 h-10 rounded-xl bg-primary/10 items-center justify-center mr-3">
                          <Ionicons name="lock-closed-outline" size={20} color={colors.primary} />
                        </View>
                        <TextInput
                          value={newPassword}
                          onChangeText={(text) => {
                            setNewPassword(text)
                            if (error) setError(null)
                          }}
                          placeholder="Create new password"
                          placeholderTextColor={colors.mutedForeground}
                          secureTextEntry={!showPassword}
                          className="flex-1 text-base text-foreground"
                        />
                        <TouchableOpacity onPress={() => setShowPassword(!showPassword)} className="p-1">
                          <Ionicons
                            name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                            size={20}
                            color={colors.mutedForeground}
                          />
                        </TouchableOpacity>
                      </View>
                    </Animated.View>

                    {/* Confirm Password Input */}
                    <Animated.View
                      entering={FadeInDown.delay(400).springify()}
                      className="mb-5"
                    >
                      <Text className="text-sm font-semibold text-foreground mb-2">
                        Confirm Password
                      </Text>
                      <View
                        className={`rounded-2xl flex-row items-center px-4 py-4 border bg-card/50 ${
                          error?.includes('match') ? 'border-destructive/60' : 'border-border/60'
                        }`}
                      >
                        <View className="w-10 h-10 rounded-xl bg-primary/10 items-center justify-center mr-3">
                          <Ionicons name="lock-closed-outline" size={20} color={colors.primary} />
                        </View>
                        <TextInput
                          value={confirmPassword}
                          onChangeText={(text) => {
                            setConfirmPassword(text)
                            if (error) setError(null)
                          }}
                          placeholder="Confirm new password"
                          placeholderTextColor={colors.mutedForeground}
                          secureTextEntry={!showConfirmPassword}
                          className="flex-1 text-base text-foreground"
                        />
                        <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)} className="p-1">
                          <Ionicons
                            name={showConfirmPassword ? 'eye-off-outline' : 'eye-outline'}
                            size={20}
                            color={colors.mutedForeground}
                          />
                        </TouchableOpacity>
                      </View>
                    </Animated.View>

                    {/* Password Requirements */}
                    <Animated.View
                      entering={FadeInDown.delay(450).springify()}
                      className="mb-5 rounded-xl bg-muted/20 p-4"
                    >
                      <Text className="text-xs font-medium text-muted-foreground mb-2">Password requirements:</Text>
                      <View className="flex-row items-center mb-1">
                        <Ionicons
                          name={newPassword.length >= 6 ? 'checkmark-circle' : 'ellipse-outline'}
                          size={14}
                          color={newPassword.length >= 6 ? '#10b981' : colors.mutedForeground}
                        />
                        <Text className={`text-xs ml-2 ${newPassword.length >= 6 ? 'text-emerald-500' : 'text-muted-foreground'}`}>
                          At least 6 characters
                        </Text>
                      </View>
                      <View className="flex-row items-center">
                        <Ionicons
                          name={newPassword === confirmPassword && confirmPassword ? 'checkmark-circle' : 'ellipse-outline'}
                          size={14}
                          color={newPassword === confirmPassword && confirmPassword ? '#10b981' : colors.mutedForeground}
                        />
                        <Text className={`text-xs ml-2 ${newPassword === confirmPassword && confirmPassword ? 'text-emerald-500' : 'text-muted-foreground'}`}>
                          Passwords match
                        </Text>
                      </View>
                    </Animated.View>
                  </>
                )}

                {/* Error Message */}
                {error && (
                  <Animated.View
                    entering={FadeIn}
                    className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 flex-row items-center"
                  >
                    <Ionicons name="alert-circle" size={18} color={colors.destructive} />
                    <Text className="text-xs text-destructive font-medium ml-2 flex-1">
                      {error}
                    </Text>
                  </Animated.View>
                )}

                {/* Submit Button */}
                <Animated.View entering={FadeInDown.delay(500).springify()}>
                  <TouchableOpacity
                    onPress={step === 'otp' ? handleVerifyOTP : handleUpdatePassword}
                    disabled={isPending}
                    className="overflow-hidden rounded-2xl"
                    activeOpacity={0.8}
                  >
                    <LinearGradient
                      colors={['#6366f1', '#8b5cf6']}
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
                        {isPending
                          ? (step === 'otp' ? 'Verifying...' : 'Updating...')
                          : (step === 'otp' ? 'Verify Code' : 'Update Password')}
                      </Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </Animated.View>

                {/* Step Indicator */}
                <Animated.View
                  entering={FadeIn.delay(600)}
                  className="flex-row justify-center items-center mt-6 gap-2"
                >
                  <View className={`w-2 h-2 rounded-full ${step === 'otp' ? 'bg-primary' : 'bg-muted'}`} />
                  <View className={`w-2 h-2 rounded-full ${step === 'password' ? 'bg-primary' : 'bg-muted'}`} />
                </Animated.View>
              </Animated.View>

              {/* Back to Sign In */}
              <Animated.View
                entering={FadeIn.delay(700)}
                className="flex-row justify-center items-center mt-8"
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

export default ResetPassword
