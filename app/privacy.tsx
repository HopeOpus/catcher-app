import { Redirect } from 'expo-router';

// The privacy policy now lives with the other legal documents, shared with the web.
export default function PrivacyRedirect() {
  return <Redirect href="/legal/privacy" />;
}
