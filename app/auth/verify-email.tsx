import React, { useEffect, useRef, useState } from "react";
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, TouchableOpacity, TouchableWithoutFeedback, View } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useThemedColors } from "@/hooks/useThemedColors";
import {
  useResendOtp,
  useResendSignInOtp,
  useVerifyOtp,
  useVerifySignInOtp,
} from "@/services/auth-hooks";

const OTP_LENGTH = 6;

const VerifyEmail = () => {
  const params = useLocalSearchParams<{ email?: string; mode?: string }>();
  const [otp, setOtp] = useState<string[]>(new Array(OTP_LENGTH).fill(""));
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const otpRefs = useRef<(TextInput | null)[]>([]);
  const mode = params.mode === "sign-in" ? "sign-in" : "sign-up";

  const { theme, colors } = useThemedColors();
  const { mutateAsync: verifySignUpOtp, isPending: isVerifyingSignUp } = useVerifyOtp();
  const { mutateAsync: resendSignUpOtp, isPending: isResendingSignUp } = useResendOtp();
  const { mutateAsync: verifySignInOtp, isPending: isVerifyingSignIn } = useVerifySignInOtp();
  const { mutateAsync: resendSignInOtp, isPending: isResendingSignIn } = useResendSignInOtp();
  const verifyOtp = mode === "sign-in" ? verifySignInOtp : verifySignUpOtp;
  const resendOtp = mode === "sign-in" ? resendSignInOtp : resendSignUpOtp;
  const isPending =
    isVerifyingSignUp || isResendingSignUp || isVerifyingSignIn || isResendingSignIn;

  const fadeIn = useSharedValue(0);
  const slideUp = useSharedValue(50);
  const iconScale = useSharedValue(0.8);
  const formScale = useSharedValue(0.95);
  const shake = useSharedValue(0);
  const spinner = useSharedValue(0);

  useEffect(() => {
    fadeIn.value = withTiming(1, { duration: 800 });
    slideUp.value = withTiming(0, { duration: 600 });
    iconScale.value = withDelay(200, withSpring(1, { damping: 15, stiffness: 200 }));
    formScale.value = withDelay(400, withSpring(1, { damping: 12, stiffness: 150 }));
  }, [fadeIn, formScale, iconScale, slideUp]);

  useEffect(() => {
    if (isPending) {
      spinner.value = withRepeat(withTiming(360, { duration: 900, easing: Easing.linear }), -1, false);
    } else {
      spinner.value = 0;
    }
  }, [isPending, spinner]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: fadeIn.value,
    transform: [{ translateY: slideUp.value }],
  }));

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: iconScale.value }],
  }));

  const formStyle = useAnimatedStyle(() => ({
    transform: [{ scale: formScale.value }],
  }));

  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shake.value }],
  }));

  const spinnerStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spinner.value}deg` }],
  }));

  const triggerShake = () => {
    shake.value = 0;
    shake.value = withSequence(
      withTiming(-8, { duration: 50 }),
      withTiming(8, { duration: 50 }),
      withTiming(-6, { duration: 40 }),
      withTiming(6, { duration: 40 }),
      withTiming(0, { duration: 40 }),
    );
  };

  const handleOtpChange = (value: string, index: number) => {
    if (error) {
      setError(null);
    }
    if (successMessage) {
      setSuccessMessage(null);
    }

    if (value.length > 1) {
      const pastedCode = value.slice(0, OTP_LENGTH).split("");
      const nextOtp = [...otp];

      pastedCode.forEach((char, pastedIndex) => {
        if (index + pastedIndex < OTP_LENGTH) {
          nextOtp[index + pastedIndex] = char;
        }
      });

      setOtp(nextOtp);
      const focusIndex = Math.min(index + pastedCode.length, OTP_LENGTH - 1);
      otpRefs.current[focusIndex]?.focus();
      return;
    }

    const nextOtp = [...otp];
    nextOtp[index] = value;
    setOtp(nextOtp);

    if (value && index < OTP_LENGTH - 1) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyPress = (key: string, index: number) => {
    if (key === "Backspace" && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async () => {
    const code = otp.join("");

    if (code.length !== OTP_LENGTH) {
      setError("Please enter the full 6-digit code.");
      triggerShake();
      return;
    }

    try {
      setError(null);
      await verifyOtp({
        email: params.email ?? "",
        otp: code,
      });
      router.replace("/(tabs)/home");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to verify that code right now. Please try again.");
      triggerShake();
    }
  };

  const handleResend = async () => {
    try {
      setError(null);
      await resendOtp({ email: params.email ?? "" });
      setSuccessMessage(
        mode === "sign-in"
          ? "A fresh sign-in code has been sent to your email."
          : "A fresh verification code has been sent to your email.",
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to resend the code right now. Please try again.");
      triggerShake();
    }
  };

  return (
    <SafeAreaView className={`flex-1 ${theme} bg-background`}>
      <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
        <ScrollView
          className="flex-1 bg-background"
          contentContainerClassName="justify-center flex min-h-[90vh]"
          keyboardShouldPersistTaps="handled"
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            className="flex-1"
          >
            <Animated.View entering={FadeIn.delay(200)} className="absolute top-4 left-4 z-10">
              <TouchableOpacity
                onPress={() => router.back()}
                className="w-11 h-11 rounded-full bg-card/80 border border-border/40 items-center justify-center"
              >
                <Ionicons name="arrow-back" size={20} color={colors.foreground} />
              </TouchableOpacity>
            </Animated.View>

            <Animated.View style={[containerStyle, shakeStyle]} className="flex-1 px-6 justify-center">
              <Animated.View style={iconStyle} className="items-center mb-8">
                <View className="relative mb-6">
                  <LinearGradient
                    colors={theme === "dark"
                      ? ["rgba(34, 197, 94, 0.18)", "rgba(6, 182, 212, 0.10)"]
                      : ["rgba(34, 197, 94, 0.14)", "rgba(6, 182, 212, 0.08)"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={{ width: 96, height: 96, borderRadius: 48, alignItems: "center", justifyContent: "center" }}
                  >
                    <View className="w-20 h-20 rounded-full bg-card border border-border/60 items-center justify-center">
                      <Ionicons name="mail-open-outline" size={36} color={colors.primary} />
                    </View>
                  </LinearGradient>
                </View>

                <Text className="text-3xl font-bold text-foreground mb-3 tracking-tight text-center">
                  {mode === "sign-in" ? "Verify Your Sign-In" : "Verify Your Email"}
                </Text>
                <Text className="text-base text-muted-foreground text-center leading-6 px-4">
                  {mode === "sign-in"
                    ? "Enter the 6-digit code we sent to confirm this sign-in on your device"
                    : "Enter the 6-digit code we sent to"}
                  {"\n"}
                  <Text className="text-foreground font-medium">{params.email || "your email address"}</Text>
                </Text>
              </Animated.View>

              <Animated.View style={formStyle}>
                <Animated.View entering={FadeInDown.delay(300).springify()} className="mb-5">
                  <Text className="text-sm font-semibold text-foreground mb-3">
                    Verification Code
                  </Text>
                  <View className="flex-row justify-between gap-2">
                    {otp.map((digit, index) => (
                      <View
                        key={index}
                        className={`flex-1 aspect-square max-w-14 rounded-xl border bg-card/50 items-center justify-center ${
                          digit ? "border-primary/60" : "border-border/60"
                        }`}
                      >
                        <TextInput
                          ref={(ref) => {
                            otpRefs.current[index] = ref;
                          }}
                          value={digit}
                          onChangeText={(text) => handleOtpChange(text.replace(/[^0-9]/g, ""), index)}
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

                {error && (
                  <Animated.View entering={FadeIn} className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 flex-row items-center">
                    <Ionicons name="alert-circle" size={18} color={colors.destructive} />
                    <Text className="text-xs text-destructive font-medium ml-2 flex-1">
                      {error}
                    </Text>
                  </Animated.View>
                )}

                {successMessage && (
                  <Animated.View entering={FadeIn} className="mb-4 rounded-xl border border-emerald-300/30 bg-emerald-500/10 px-4 py-3 flex-row items-center">
                    <Ionicons name="checkmark-circle" size={18} color="#10b981" />
                    <Text className="text-xs text-emerald-600 dark:text-emerald-400 font-medium ml-2 flex-1">
                      {successMessage}
                    </Text>
                  </Animated.View>
                )}

                <Animated.View entering={FadeInDown.delay(400).springify()}>
                  <TouchableOpacity
                    onPress={handleVerify}
                    disabled={isPending}
                    className="overflow-hidden rounded-2xl"
                    activeOpacity={0.8}
                  >
                    <LinearGradient
                      colors={["#0f766e", "#0891b2"]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      className={`h-14 justify-center items-center flex-row ${isPending ? "opacity-70" : ""}`}
                      style={{ height: 56, justifyContent: "center", alignItems: "center", flexDirection: "row" }}
                    >
                      {isPending && (
                        <Animated.View
                          className="w-5 h-5 border-2 border-white border-t-transparent rounded-full mr-3"
                          style={spinnerStyle}
                        />
                      )}
                      <Text className="text-base font-semibold text-white">
                        {isPending ? "Verifying..." : "Verify Email"}
                      </Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </Animated.View>

                <Animated.View entering={FadeInDown.delay(500).springify()} className="mt-5 items-center">
                  <TouchableOpacity onPress={handleResend} disabled={isPending}>
                    <Text className={`text-sm font-medium ${isPending ? "text-muted-foreground" : "text-primary"}`}>
                      Resend code
                    </Text>
                  </TouchableOpacity>
                </Animated.View>
              </Animated.View>
            </Animated.View>
          </KeyboardAvoidingView>
        </ScrollView>
      </TouchableWithoutFeedback>
    </SafeAreaView>
  );
};

export default VerifyEmail;
