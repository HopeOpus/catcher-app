import { useMutation } from "@tanstack/react-query";
import {
  isClerkAPIResponseError,
  useAuth as useClerkAuth,
  useClerk,
  useSSO,
  useUser as useClerkUser,
} from "@clerk/expo";
import {
  useSignIn as useLegacySignIn,
  useSignUp as useLegacySignUp,
} from "@clerk/expo/legacy";

const QUERY_KEYS = {
  signUp: "signUp",
  signIn: "signIn",
  signOut: "signOut",
  performOAuth: "performOAuth",
  validateResetPasswordOTP: "validateResetPasswordOTP",
  verifyOtp: "verifyOtp",
  resendOtp: "resendOtp",
  requestResetPasswordOTP: "requestResetPasswordOTP",
  updateAuthUser: "updateAuthUser",
  getSession: "getSession",
  getUser: "getUser",
};

function getErrorMessage(error: unknown, fallback: string) {
  if (isClerkAPIResponseError(error)) {
    const firstError = error.errors?.[0];
    return firstError?.longMessage || firstError?.message || fallback;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}

function requireLoaded(isLoaded: boolean, message = "Authentication is still loading. Please try again.") {
  if (!isLoaded) {
    throw new Error(message);
  }
}

function requireSetActive<T>(setActive: ((params: { session: string }) => Promise<T>) | undefined) {
  if (!setActive) {
    throw new Error("Unable to activate this session right now. Please try again.");
  }

  return setActive;
}

export const useSignUp = () => {
  const { isLoaded, signUp, setActive } = useLegacySignUp();

  return useMutation({
    mutationKey: [QUERY_KEYS.signUp],
    retry: false,
    mutationFn: async ({
      email,
      password,
      metadata = {},
    }: {
      email: string;
      password: string;
      metadata?: Record<string, string>;
    }) => {
      requireLoaded(isLoaded);

      if (!signUp) {
        throw new Error("Sign up is not ready yet. Please try again.");
      }

      try {
        const result = await signUp.create({
          emailAddress: email,
          password,
          unsafeMetadata: metadata,
        });

        if (result.status === "complete" && result.createdSessionId) {
          await requireSetActive(setActive)({ session: result.createdSessionId });
          return { status: "complete" as const, data: result };
        }

        await signUp.prepareEmailAddressVerification({ strategy: "email_code" });
        return { status: "needs_email_verification" as const, data: result };
      } catch (error) {
        throw new Error(getErrorMessage(error, "Unable to create your account right now. Please try again."));
      }
    },
  });
};

export const useSignIn = () => {
  const { isLoaded, signIn, setActive } = useLegacySignIn();

  return useMutation({
    mutationKey: [QUERY_KEYS.signIn],
    retry: false,
    mutationFn: async ({ email, password }: { email: string; password: string }) => {
      requireLoaded(isLoaded);

      if (!signIn) {
        throw new Error("Sign in is not ready yet. Please try again.");
      }

      try {
        const result = await signIn.create({
          identifier: email,
          password,
        });

        if (result.status === "complete" && result.createdSessionId) {
          await requireSetActive(setActive)({ session: result.createdSessionId });
          return { status: "complete" as const, data: result };
        }

        if (result.status === "needs_second_factor") {
          const emailCodeFactor = (result.supportedSecondFactors ?? []).find(
            (factor: any) => factor?.strategy === "email_code",
          ) as any;

          if (emailCodeFactor?.emailAddressId) {
            await signIn.prepareSecondFactor({
              strategy: "email_code" as any,
              emailAddressId: emailCodeFactor.emailAddressId,
            } as any);

            return {
              status: "needs_second_factor" as const,
              strategy: "email_code" as const,
              data: result,
            };
          }

          throw new Error(
            "This sign-in needs an additional verification step that the mobile app does not support yet.",
          );
        }

        throw new Error(
          `Your sign-in could not be completed yet. Current status: ${result.status}.`,
        );
      } catch (error) {
        throw new Error(getErrorMessage(error, "Unable to sign in right now. Please try again."));
      }
    },
  });
};

export const useSignOut = () => {
  const clerk = useClerk();

  return useMutation({
    mutationKey: [QUERY_KEYS.signOut],
    retry: false,
    mutationFn: async () => {
      try {
        await clerk.signOut();
      } catch (error) {
        throw new Error(getErrorMessage(error, "Unable to sign out right now. Please try again."));
      }
    },
  });
};

export const useOAuth = () => {
  const { startSSOFlow } = useSSO();

  return useMutation({
    mutationKey: [QUERY_KEYS.performOAuth],
    retry: false,
    mutationFn: async () => {
      try {
        const { createdSessionId, setActive, authSessionResult } = await startSSOFlow({
          strategy: "oauth_google",
        });

        if (!createdSessionId || !setActive) {
          if (authSessionResult?.type === "cancel" || authSessionResult?.type === "dismiss") {
            throw new Error("Google sign-in was cancelled.");
          }

          throw new Error("Unable to continue with Google right now. Please try again.");
        }

        await setActive({ session: createdSessionId });
        return { createdSessionId };
      } catch (error) {
        throw new Error(getErrorMessage(error, "Unable to continue with Google right now. Please try again."));
      }
    },
  });
};

export const useValidateResetPasswordOTP = () => {
  const { isLoaded, signIn } = useLegacySignIn();

  return useMutation({
    mutationKey: [QUERY_KEYS.validateResetPasswordOTP],
    retry: false,
    mutationFn: async ({ token, email }: { token: string; email: string }) => {
      requireLoaded(isLoaded);

      if (!signIn) {
        throw new Error("Password reset is not ready yet. Please try again.");
      }

      try {
        if (signIn.identifier !== email || signIn.status === "needs_identifier") {
          await signIn.create({
            strategy: "reset_password_email_code",
            identifier: email,
          });
        }

        const result = await signIn.attemptFirstFactor({
          strategy: "reset_password_email_code",
          code: token,
        });

        if (result.status !== "needs_new_password" && result.status !== "complete") {
          throw new Error("That code could not be verified. Please request a new one and try again.");
        }

        return { data: result, error: null };
      } catch (error) {
        return {
          data: null,
          error: {
            message: getErrorMessage(error, "Invalid or expired code. Please try again."),
          },
        };
      }
    },
  });
};

export const useVerifyOtp = () => {
  const { isLoaded, signUp, setActive } = useLegacySignUp();

  return useMutation({
    mutationKey: [QUERY_KEYS.verifyOtp],
    retry: false,
    mutationFn: async ({ otp }: { email: string; otp: string }) => {
      requireLoaded(isLoaded);

      if (!signUp) {
        throw new Error("Email verification is not ready yet. Please try again.");
      }

      try {
        const result = await signUp.attemptEmailAddressVerification({ code: otp });

        if (result.status !== "complete" || !result.createdSessionId) {
          throw new Error("Your email could not be verified yet. Please try again.");
        }

        await requireSetActive(setActive)({ session: result.createdSessionId });
        return { data: result, error: null };
      } catch (error) {
        throw new Error(getErrorMessage(error, "Unable to verify that code right now. Please try again."));
      }
    },
  });
};

export const useVerifySignInOtp = () => {
  const { isLoaded, signIn, setActive } = useLegacySignIn();

  return useMutation({
    mutationKey: [QUERY_KEYS.verifyOtp, "signInSecondFactor"],
    retry: false,
    mutationFn: async ({ otp }: { email: string; otp: string }) => {
      requireLoaded(isLoaded);

      if (!signIn) {
        throw new Error("Sign-in verification is not ready yet. Please try again.");
      }

      try {
        const result = await signIn.attemptSecondFactor({
          strategy: "email_code" as any,
          code: otp,
        } as any);

        if (result.status !== "complete" || !result.createdSessionId) {
          throw new Error("Your sign-in verification could not be completed yet. Please try again.");
        }

        await requireSetActive(setActive)({ session: result.createdSessionId });
        return { data: result, error: null };
      } catch (error) {
        throw new Error(getErrorMessage(error, "Unable to verify that sign-in code right now. Please try again."));
      }
    },
  });
};

export const useResendOtp = () => {
  const { isLoaded, signUp } = useLegacySignUp();

  return useMutation({
    mutationKey: [QUERY_KEYS.resendOtp],
    retry: false,
    mutationFn: async (_payload: { email: string }) => {
      requireLoaded(isLoaded);

      if (!signUp) {
        throw new Error("Email verification is not ready yet. Please try again.");
      }

      try {
        const result = await signUp.prepareEmailAddressVerification({ strategy: "email_code" });
        return { data: result, error: null };
      } catch (error) {
        throw new Error(getErrorMessage(error, "Unable to resend the code right now. Please try again."));
      }
    },
  });
};

export const useResendSignInOtp = () => {
  const { isLoaded, signIn } = useLegacySignIn();

  return useMutation({
    mutationKey: [QUERY_KEYS.resendOtp, "signInSecondFactor"],
    retry: false,
    mutationFn: async (_payload: { email: string }) => {
      requireLoaded(isLoaded);

      if (!signIn) {
        throw new Error("Sign-in verification is not ready yet. Please try again.");
      }

      const emailCodeFactor = (signIn.supportedSecondFactors ?? []).find(
        (factor: any) => factor?.strategy === "email_code",
      ) as any;

      if (!emailCodeFactor?.emailAddressId) {
        throw new Error("Email code verification is not available for this sign-in.");
      }

      try {
        const result = await signIn.prepareSecondFactor({
          strategy: "email_code" as any,
          emailAddressId: emailCodeFactor.emailAddressId,
        } as any);
        return { data: result, error: null };
      } catch (error) {
        throw new Error(getErrorMessage(error, "Unable to resend the sign-in code right now. Please try again."));
      }
    },
  });
};

export const useRequestPasswordResetOTP = () => {
  const { isLoaded, signIn } = useLegacySignIn();

  return useMutation({
    mutationKey: [QUERY_KEYS.requestResetPasswordOTP],
    retry: false,
    mutationFn: async (email: string) => {
      requireLoaded(isLoaded);

      if (!signIn) {
        throw new Error("Password reset is not ready yet. Please try again.");
      }

      try {
        return await signIn.create({
          strategy: "reset_password_email_code",
          identifier: email,
        });
      } catch (error) {
        throw new Error(getErrorMessage(error, "Unable to send a reset code right now. Please try again."));
      }
    },
  });
};

export const useUpdateAuthUser = () => {
  const { isLoaded, signIn, setActive } = useLegacySignIn();

  return useMutation({
    mutationKey: [QUERY_KEYS.updateAuthUser],
    retry: false,
    mutationFn: async ({ password }: { password: string; metadata?: Record<string, string> }) => {
      requireLoaded(isLoaded);

      if (!signIn) {
        throw new Error("Password reset is not ready yet. Please try again.");
      }

      try {
        const result = await signIn.resetPassword({
          password,
          signOutOfOtherSessions: true,
        });

        if (result.status !== "complete" || !result.createdSessionId) {
          throw new Error("Your password could not be updated yet. Please try again.");
        }

        await requireSetActive(setActive)({ session: result.createdSessionId });
        return { data: result };
      } catch (error) {
        return {
          error: {
            message: getErrorMessage(error, "Failed to update password. Please try again."),
          },
        };
      }
    },
  });
};

export const useGetSession = () => {
  const auth = useClerkAuth();

  return useMutation({
    mutationKey: [QUERY_KEYS.getSession],
    mutationFn: async () => ({
      sessionId: auth.sessionId ?? null,
      isSignedIn: auth.isSignedIn ?? false,
    }),
  });
};

export const useGetUser = () => {
  const { user } = useClerkUser();

  return useMutation({
    mutationKey: [QUERY_KEYS.getUser],
    mutationFn: async () => user ?? null,
  });
};
