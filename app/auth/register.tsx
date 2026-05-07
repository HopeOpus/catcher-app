import { View, Text, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView, TouchableWithoutFeedback, Keyboard, ActivityIndicator, Image } from 'react-native'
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
} from 'react-native-reanimated'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { useColorScheme } from '@/hooks/useColorScheme'
import { useThemedColors } from '@/hooks/useThemedColors'
import { router, useLocalSearchParams } from 'expo-router'
import { useOAuth, useSignUp } from '@/services/auth-hooks'
import { useSession } from '@/contexts/session-context'

interface RegisterFormData {
  displayName: string
  email: string
  password: string
  confirmPassword: string
  nin: string
  nextOfKinName: string
  nextOfKinPhone: string
}

const Register = () => {
  const colorScheme = useColorScheme()
  const params = useLocalSearchParams<{ ref?: string | string[] }>()
  const { pendingReferralCode, setPendingReferralCode } = useSession()
  
  const [formData, setFormData] = useState<RegisterFormData>({
    displayName: '',
    email: '',
    password: '',
    confirmPassword: '',
    nin: '',
    nextOfKinName: '',
    nextOfKinPhone: ''
  })
  const [step, setStep] = useState<1 | 2>(1) // Step 1: Basic info, Step 2: Additional info
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [errors, setErrors] = useState<Partial<RegisterFormData>>({})
  const [authError, setAuthError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const { theme, colors } = useThemedColors()
  const { mutateAsync: signUp, isPending, error: signUpError } = useSignUp()
  const { mutateAsync: performOAuth, isPending: isOAuthPending, error: oauthError } = useOAuth()

  // Animation values
  const fadeIn = useSharedValue(0)
  const slideUp = useSharedValue(50)
  const logoScale = useSharedValue(0.8)
  const formScale = useSharedValue(0.95)
  const shake = useSharedValue(0)
  const spinner = useSharedValue(0)

  useEffect(() => {
    // Entrance animations
    fadeIn.value = withTiming(1, { duration: 800 })
    slideUp.value = withTiming(0, { duration: 600 })
    logoScale.value = withDelay(200, withSpring(1, { damping: 15, stiffness: 200 }))
    formScale.value = withDelay(400, withSpring(1, { damping: 12, stiffness: 150 }))
  }, [fadeIn, formScale, logoScale, slideUp])

  useEffect(() => {
    const paramValue = Array.isArray(params.ref) ? params.ref[0] : params.ref

    if (!paramValue) {
      return
    }

    void setPendingReferralCode(paramValue)
  }, [params.ref, setPendingReferralCode])

  const containerStyle = useAnimatedStyle(() => ({
    opacity: fadeIn.value,
    transform: [{ translateY: slideUp.value }]
  }))

  const logoStyle = useAnimatedStyle(() => ({
    transform: [{ scale: logoScale.value }]
  }))

  const formStyle = useAnimatedStyle(() => ({
    transform: [{ scale: formScale.value }]
  }))

  const handleInputChange = (field: keyof RegisterFormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }))
    }
    if (authError) {
      setAuthError(null)
    }
    if (successMessage) {
      setSuccessMessage(null)
    }
  }

  const validateStep1 = (): boolean => {
    const newErrors: Partial<RegisterFormData> = {}

    if (!formData.displayName.trim()) {
      newErrors.displayName = 'Display name is required'
    } else if (formData.displayName.trim().length < 2) {
      newErrors.displayName = 'Display name must be at least 2 characters'
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required'
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email'
    }

    if (!formData.password) {
      newErrors.password = 'Password is required'
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters'
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password'
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const validateStep2 = (): boolean => {
    const newErrors: Partial<RegisterFormData> = {}

    // NIN validation - must be exactly 11 digits if provided
    if (formData.nin.trim()) {
      const ninDigits = formData.nin.replace(/\D/g, '')
      if (ninDigits.length !== 11) {
        newErrors.nin = 'NIN must be exactly 11 digits'
      }
    }

    // Next of Kin phone validation if provided
    if (formData.nextOfKinPhone.trim()) {
      const phoneDigits = formData.nextOfKinPhone.replace(/\D/g, '')
      if (phoneDigits.length < 10 || phoneDigits.length > 15) {
        newErrors.nextOfKinPhone = 'Please enter a valid phone number'
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleNextStep = () => {
    if (!validateStep1()) {
      triggerShake()
      return
    }
    setStep(2)
  }

  const handlePreviousStep = () => {
    setStep(1)
    setErrors({})
  }

  const triggerShake = () => {
    shake.value = 0
    shake.value = withSequence(
      withTiming(-6, { duration: 50 }),
      withTiming(6, { duration: 50 }),
      withTiming(-4, { duration: 40 }),
      withTiming(4, { duration: 40 }),
      withTiming(0, { duration: 40 })
    )
  }

  const handleRegister = async () => {
    if (!validateStep2()) {
      triggerShake()
      return
    }
    try {
      const payload = {
        displayName: formData.displayName.trim(),
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
        nin: formData.nin.replace(/\D/g, ''), // Store only digits
        nextOfKinName: formData.nextOfKinName.trim(),
        nextOfKinPhone: formData.nextOfKinPhone.replace(/\D/g, ''), // Store only digits
      }
      setAuthError(null)
      const response = await signUp({
        email: payload.email,
        password: payload.password,
        metadata: {
          display_name: payload.displayName,
          nin: payload.nin,
          next_of_kin_name: payload.nextOfKinName,
          next_of_kin_phone: payload.nextOfKinPhone,
        }
      })

      if ((response as any)?.error) {
        throw new Error((response as any).error?.message ?? 'Unable to create account right now.')
      }

      if ((response as any)?.status === 'complete') {
        router.replace('/(tabs)/home')
        return
      }

      setSuccessMessage('Account created successfully. Please verify your email to continue.')
      setTimeout(() => {
        router.push({
          pathname: '/auth/verify-email' as any,
          params: { email: payload.email } as any,
        })
      }, 500)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to create account right now. Please try again.'
      setAuthError(message)
      triggerShake()
      console.error('Registration failed:', error)
    } finally {
      // spinner controlled by effect
    }
  }

  const handleSocialRegister = async () => {
    try {
      setAuthError(null)
      setSuccessMessage(null)
      await performOAuth()
      router.push('/(tabs)/home')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to continue with Google right now. Please try again.'
      setAuthError(message)
      triggerShake()
      console.error('OAuth signup failed:', error)
    }
  }

  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }))
  const spinnerStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${spinner.value}deg` }] }))

  useEffect(() => {
    if (isPending || isOAuthPending) {
      spinner.value = withRepeat(withTiming(360, { duration: 900, easing: Easing.linear }), -1, false)
    } else {
      spinner.value = 0
    }
  }, [isOAuthPending, isPending, spinner])

  useEffect(() => {
    if (signUpError) {
      const message = signUpError instanceof Error ? signUpError.message : 'Unable to create account right now. Please try again.'
      setAuthError(message)
    }
  }, [signUpError])

  useEffect(() => {
    if (oauthError) {
      const message = oauthError instanceof Error ? oauthError.message : 'Unable to continue with Google right now. Please try again.'
      setAuthError(message)
    }
  }, [oauthError])

  return (
    <SafeAreaView className={`flex-1 ${theme} bg-background`}>
      <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
        <ScrollView className="flex-1 bg-background" contentContainerClassName='justify-center flex min-h-[98vh]'>
          <KeyboardAvoidingView 
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            className="flex-1 mt-10"
          >
            <Animated.View 
              style={[containerStyle, shakeStyle]}
              className="flex-1 px-6 justify-center py-8"
            >
            {/* Logo Section */}
            <Animated.View style={[logoStyle]} className="items-center mb-8">
              <View className="w-24 h-24 rounded-[28px] justify-center items-center mb-6 shadow-xl border border-border/60 bg-card/80 p-3 overflow-hidden">
                <Image
                  source={require('../../assets/images/catcher_app_icon.png')}
                  style={{ width: '100%', height: '100%', resizeMode: 'contain' }}
                />
              </View>
              <Text className="text-4xl font-bold text-foreground mb-2 tracking-tight">
                {step === 1 ? 'Create Account' : 'Additional Info'}
              </Text>
              <Text className="text-base text-muted-foreground text-center leading-6 px-2">
                {step === 1
                  ? 'Build a trusted record. Deter theft. Verify before trading.'
                  : 'Help us secure your account with additional details.'}
              </Text>

              {pendingReferralCode ? (
                <View className="mt-4 rounded-2xl border border-primary/20 bg-primary/10 px-4 py-3">
                  <View className="flex-row items-center justify-center">
                    <Ionicons name="gift-outline" size={16} color={colors.primary} />
                    <Text className="ml-2 text-sm font-semibold text-primary">
                      Referral applied: {pendingReferralCode}
                    </Text>
                  </View>
                  <Text className="mt-1 text-center text-xs text-muted-foreground">
                    Complete your first paid or credit-backed registration to qualify this referral.
                  </Text>
                </View>
              ) : null}

              {/* Step Indicator */}
              <View className="flex-row items-center mt-4 gap-2">
                <View className={`w-8 h-1 rounded-full ${step === 1 ? 'bg-primary' : 'bg-muted'}`} />
                <View className={`w-8 h-1 rounded-full ${step === 2 ? 'bg-primary' : 'bg-muted'}`} />
              </View>
            </Animated.View>

            {/* Form Section */}
            <Animated.View style={formStyle}>
              {step === 1 ? (
                <>
                  {/* Display Name Input */}
                  <View className="mb-4">
                    <Text className="text-sm font-semibold text-foreground mb-2">
                      Display Name
                    </Text>
                    <View
                      className={`rounded-xl flex-row items-center px-4 py-2.5 border ${
                        errors.displayName ? 'border-destructive/60 border-2' : 'border-border'
                      }`}
                    >
                      <Ionicons name="person-outline" size={20} color={colors.mutedForeground} />
                      <TextInput
                        value={formData.displayName}
                        onChangeText={(text) => handleInputChange('displayName', text)}
                        placeholder="Enter your display name"
                        placeholderTextColor={colors.mutedForeground}
                        autoCapitalize="words"
                        autoCorrect={false}
                        className="flex-1 text-base text-foreground ml-3"
                      />
                    </View>
                    {errors.displayName && (
                      <Text className="text-xs text-destructive/60 mt-1 ml-1">
                        {errors.displayName}
                      </Text>
                    )}
                  </View>

                  {/* Email Input */}
                  <View className="mb-4">
                    <Text className="text-sm font-semibold text-foreground mb-2">
                      Email
                    </Text>
                    <View
                      className={`rounded-xl flex-row items-center px-4 py-2.5 border ${
                        errors.email ? 'border-destructive/60 border-2' : 'border-border'
                      }`}
                    >
                      <Ionicons name="mail-outline" size={20} color={colors.mutedForeground} />
                      <TextInput
                        value={formData.email}
                        onChangeText={(text) => handleInputChange('email', text)}
                        placeholder="Enter your email"
                        placeholderTextColor={colors.mutedForeground}
                        keyboardType="email-address"
                        autoCapitalize="none"
                        autoCorrect={false}
                        className="flex-1 text-base text-foreground ml-3"
                      />
                    </View>
                    {errors.email && (
                      <Text className="text-xs text-destructive/60 mt-1 ml-1">
                        {errors.email}
                      </Text>
                    )}
                  </View>

                  {/* Password Input */}
                  <View className="mb-4">
                    <Text className="text-sm font-semibold text-foreground mb-2">
                      Password
                    </Text>
                    <View
                      className={`rounded-xl flex-row items-center px-4 py-2.5 border ${
                        errors.password ? 'border-destructive/60 border-2' : 'border-border'
                      }`}
                    >
                      <Ionicons name="lock-closed-outline" size={20} color={colors.mutedForeground} />
                      <TextInput
                        value={formData.password}
                        onChangeText={(text) => handleInputChange('password', text)}
                        placeholder="Create a password"
                        placeholderTextColor={colors.mutedForeground}
                        secureTextEntry={!showPassword}
                        className="flex-1 text-base text-foreground ml-3"
                      />
                      <TouchableOpacity
                        onPress={() => setShowPassword(!showPassword)}
                        className="p-1"
                      >
                        <Ionicons
                          name={showPassword ? "eye-off-outline" : "eye-outline"}
                          size={20}
                          color={colors.mutedForeground}
                        />
                      </TouchableOpacity>
                    </View>
                    {errors.password && (
                      <Text className="text-xs text-destructive/60 mt-1 ml-1">
                        {errors.password}
                      </Text>
                    )}
                  </View>

                  {/* Confirm Password Input */}
                  <View className="mb-4">
                    <Text className="text-sm font-semibold text-foreground mb-2">
                      Confirm Password
                    </Text>
                    <View
                      className={`rounded-xl flex-row items-center px-4 py-2.5 border ${
                        errors.confirmPassword ? 'border-destructive/60 border-2' : 'border-border'
                      }`}
                    >
                      <Ionicons name="lock-closed-outline" size={20} color={colors.mutedForeground} />
                      <TextInput
                        value={formData.confirmPassword}
                        onChangeText={(text) => handleInputChange('confirmPassword', text)}
                        placeholder="Confirm your password"
                        placeholderTextColor={colors.mutedForeground}
                        secureTextEntry={!showConfirmPassword}
                        className="flex-1 text-base text-foreground ml-3"
                      />
                      <TouchableOpacity
                        onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="p-1"
                      >
                        <Ionicons
                          name={showConfirmPassword ? "eye-off-outline" : "eye-outline"}
                          size={20}
                          color={colors.mutedForeground}
                        />
                      </TouchableOpacity>
                    </View>
                    {errors.confirmPassword && (
                      <Text className="text-xs text-destructive/60 mt-1 ml-1">
                        {errors.confirmPassword}
                      </Text>
                    )}
                  </View>

                  {authError && (
                    <View className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3">
                      <Text className="text-xs text-destructive font-medium">{authError}</Text>
                    </View>
                  )}

                  {/* Next Step Button */}
                  <TouchableOpacity
                    onPress={handleNextStep}
                    className="bg-primary rounded-xl h-14 justify-center items-center flex-row shadow-lg"
                    accessibilityRole="button"
                    accessibilityLabel="Continue to next step"
                  >
                    <Text className="text-base font-semibold text-primary-foreground">
                      Continue
                    </Text>
                    <Ionicons name="arrow-forward" size={20} color="white" style={{ marginLeft: 8 }} />
                  </TouchableOpacity>

                  {/* OR Divider */}
                  <View className="flex-row items-center my-6 hidden" accessibilityElementsHidden={isPending || isOAuthPending} importantForAccessibility="no-hide-descendants">
                    <View className="flex-1 h-px bg-border" />
                    <Text className="px-4 text-sm text-muted-foreground">or continue with</Text>
                    <View className="flex-1 h-px bg-border" />
                  </View>

                  {/* Social Login Buttons */}
                  <View className="flex-row justify-center gap-x-4 mb-4 hidden">
                    {/* Google */}
                    <TouchableOpacity
                      onPress={handleSocialRegister}
                      disabled={isOAuthPending}
                      className={`w-14 h-14 bg-card border border-border rounded-xl justify-center items-center shadow-sm ${isOAuthPending ? 'opacity-60' : ''}`}
                      accessibilityLabel="Sign up with Google"
                    >
                      {isOAuthPending ? (
                        <ActivityIndicator size="small" color={colorScheme === 'dark' ? '#ffffff' : '#222222'} />
                      ) : (
                        <Ionicons name="logo-google" size={24} color="#4285F4" />
                      )}
                    </TouchableOpacity>

                    {/* GitHub */}
                    <TouchableOpacity
                      onPress={() => console.log('GitHub signup coming soon')}
                      disabled={isOAuthPending}
                      className="w-14 h-14 bg-card border border-border rounded-xl justify-center items-center shadow-sm"
                      accessibilityLabel="Sign up with GitHub"
                    >
                      <Ionicons name="logo-github" size={24} color={colorScheme === 'dark' ? '#FFFFFF' : '#24292e'} />
                    </TouchableOpacity>

                    {/* Twitter/X */}
                    <TouchableOpacity
                      onPress={() => console.log('Twitter signup coming soon')}
                      disabled={isOAuthPending}
                      className="w-14 h-14 bg-card border border-border rounded-xl justify-center items-center shadow-sm"
                      accessibilityLabel="Sign up with Twitter"
                    >
                      <Ionicons name="logo-twitter" size={24} color="#1DA1F2" />
                    </TouchableOpacity>
                  </View>
                </>
              ) : (
                <>
                  {/* Step 2: NIN and Next of Kin */}

                  {/* NIN Input */}
                  <View className="mb-4">
                    <View className="flex-row items-center mb-2">
                      <Text className="text-sm font-semibold text-foreground">
                        NIN (National Identification Number)
                      </Text>
                      <View className="ml-2 px-2 py-0.5 rounded-full bg-muted/50">
                        <Text className="text-[10px] text-muted-foreground">Optional</Text>
                      </View>
                    </View>
                    <View
                      className={`rounded-xl flex-row items-center px-4 py-2.5 border ${
                        errors.nin ? 'border-destructive/60 border-2' : 'border-border'
                      }`}
                    >
                      <Ionicons name="card-outline" size={20} color={colors.mutedForeground} />
                      <TextInput
                        value={formData.nin}
                        onChangeText={(text) => handleInputChange('nin', text.replace(/\D/g, '').slice(0, 11))}
                        placeholder="Enter your 11-digit NIN"
                        placeholderTextColor={colors.mutedForeground}
                        keyboardType="number-pad"
                        maxLength={11}
                        className="flex-1 text-base text-foreground ml-3"
                      />
                      {formData.nin.length > 0 && (
                        <Text className={`text-xs ${formData.nin.length === 11 ? 'text-emerald-500' : 'text-muted-foreground'}`}>
                          {formData.nin.length}/11
                        </Text>
                      )}
                    </View>
                    {errors.nin && (
                      <Text className="text-xs text-destructive/60 mt-1 ml-1">
                        {errors.nin}
                      </Text>
                    )}
                  </View>

                  {/* Next of Kin Section Header */}
                  <View className="mb-4 mt-2">
                    <View className="flex-row items-center mb-1">
                      <Ionicons name="people-outline" size={18} color={colors.primary} />
                      <Text className="text-sm font-semibold text-foreground ml-2">
                        Next of Kin Information
                      </Text>
                      <View className="ml-2 px-2 py-0.5 rounded-full bg-muted/50">
                        <Text className="text-[10px] text-muted-foreground">Optional</Text>
                      </View>
                    </View>
                    <Text className="text-xs text-muted-foreground">
                      Emergency contact for account recovery
                    </Text>
                  </View>

                  {/* Next of Kin Name */}
                  <View className="mb-4">
                    <Text className="text-sm font-semibold text-foreground mb-2">
                      Next of Kin Name
                    </Text>
                    <View
                      className={`rounded-xl flex-row items-center px-4 py-2.5 border ${
                        errors.nextOfKinName ? 'border-destructive/60 border-2' : 'border-border'
                      }`}
                    >
                      <Ionicons name="person-outline" size={20} color={colors.mutedForeground} />
                      <TextInput
                        value={formData.nextOfKinName}
                        onChangeText={(text) => handleInputChange('nextOfKinName', text)}
                        placeholder="Full name of next of kin"
                        placeholderTextColor={colors.mutedForeground}
                        autoCapitalize="words"
                        className="flex-1 text-base text-foreground ml-3"
                      />
                    </View>
                    {errors.nextOfKinName && (
                      <Text className="text-xs text-destructive/60 mt-1 ml-1">
                        {errors.nextOfKinName}
                      </Text>
                    )}
                  </View>

                  {/* Next of Kin Phone */}
                  <View className="mb-4">
                    <Text className="text-sm font-semibold text-foreground mb-2">
                      Next of Kin Phone Number
                    </Text>
                    <View
                      className={`rounded-xl flex-row items-center px-4 py-2.5 border ${
                        errors.nextOfKinPhone ? 'border-destructive/60 border-2' : 'border-border'
                      }`}
                    >
                      <Ionicons name="call-outline" size={20} color={colors.mutedForeground} />
                      <TextInput
                        value={formData.nextOfKinPhone}
                        onChangeText={(text) => handleInputChange('nextOfKinPhone', text.replace(/[^0-9+\-\s]/g, ''))}
                        placeholder="Phone number"
                        placeholderTextColor={colors.mutedForeground}
                        keyboardType="phone-pad"
                        className="flex-1 text-base text-foreground ml-3"
                      />
                    </View>
                    {errors.nextOfKinPhone && (
                      <Text className="text-xs text-destructive/60 mt-1 ml-1">
                        {errors.nextOfKinPhone}
                      </Text>
                    )}
                  </View>

                  {authError && (
                    <View className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3">
                      <Text className="text-xs text-destructive font-medium">{authError}</Text>
                    </View>
                  )}

                  {successMessage && (
                    <View className="mb-4 rounded-xl border border-emerald-300/40 bg-emerald-500/10 px-4 py-3">
                      <Text className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">{successMessage}</Text>
                    </View>
                  )}

                  {/* Action Buttons */}
                  <View className="flex-row gap-3">
                    {/* Back Button */}
                    <TouchableOpacity
                      onPress={handlePreviousStep}
                      className="flex-1 rounded-xl h-14 justify-center items-center flex-row border border-border"
                      accessibilityRole="button"
                      accessibilityLabel="Go back"
                    >
                      <Ionicons name="arrow-back" size={20} color={colors.foreground} style={{ marginRight: 8 }} />
                      <Text className="text-base font-semibold text-foreground">
                        Back
                      </Text>
                    </TouchableOpacity>

                    {/* Register Button */}
                    <TouchableOpacity
                      onPress={handleRegister}
                      disabled={isPending || isOAuthPending}
                      className={`flex-1 bg-primary rounded-xl h-14 justify-center items-center flex-row shadow-lg ${
                        (isPending || isOAuthPending) ? 'opacity-70' : 'opacity-100'
                      }`}
                      accessibilityRole="button"
                      accessibilityLabel="Create your account"
                    >
                      {(isPending || isOAuthPending) && (
                        <Animated.View className="w-5 h-5 border-2 border-primary-foreground border-t-transparent rounded-full mr-3" style={spinnerStyle} />
                      )}
                      <Text className="text-base font-semibold text-primary-foreground">
                        {isPending || isOAuthPending ? 'Creating...' : 'Create Account'}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {/* Skip Option */}
                  <TouchableOpacity
                    onPress={handleRegister}
                    disabled={isPending || isOAuthPending}
                    className="mt-4 items-center"
                  >
                    <Text className="text-sm text-muted-foreground">
                      Skip for now
                    </Text>
                  </TouchableOpacity>
                </>
              )}
            </Animated.View>

            {/* Sign In Link */}
            <View className="flex-row justify-center items-center mt-8">
              <Text className="text-sm text-muted-foreground">
                Already have an account?{' '}
              </Text>
              <TouchableOpacity onPress={() => router.push('/auth/login')}>
                <Text className="text-sm text-primary font-semibold">
                  Sign In
                </Text>
              </TouchableOpacity>
            </View>
            <View className="mt-8 items-center">
              <Text className="text-[11px] text-muted-foreground text-center leading-4 px-4">
                By creating an account you agree to our Terms & Privacy. Transparency reduces theft and fraud.
              </Text>
            </View>
          </Animated.View>
          </KeyboardAvoidingView>
        </ScrollView>
      </TouchableWithoutFeedback>
    </SafeAreaView>
  )
}

export default Register


