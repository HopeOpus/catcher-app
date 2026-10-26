// Mirrors the web app's lib/support.ts.
export const SUPPORT_EMAIL = process.env.EXPO_PUBLIC_SUPPORT_EMAIL || "support@catcher.com.ng";

type MailtoOptions = {
  subject: string;
  body: string;
};

export function buildSupportMailto({ subject, body }: MailtoOptions): string {
  return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
