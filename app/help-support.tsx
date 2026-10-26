import React from 'react';
import { Alert, Linking, View } from 'react-native';
import { Globe, Mail, MessageCircle } from 'lucide-react-native';
import { Disclosure } from '@/components/ui/disclosure';
import { Card, ListGroup, ListRow, ScrollBody, SectionHeader, Text } from '@/components/ui';
import { buildSupportMailto, SUPPORT_EMAIL } from '@/lib/support';
import { PROPERTY_GRACE_DAYS_LABEL, planPriceSummary } from '@/lib/plan-copy';
import { WEB_BASE_URL, openWebPage } from '@/lib/web-links';

const WHATSAPP_NUMBER = '2349135819955';

const FAQS: { q: string; a: string }[] = [
  {
    q: 'How do I register a property?',
    a: 'Tap Register a property on Home or the + on the Properties tab. Choose the type, enter the name and exact serial number, add photos, then pick a plan.',
  },
  {
    q: 'How do I check an item before buying?',
    a: 'Open the Registry tab and search the serial number, IMEI or VIN. The record shows whether it has been reported stolen and who it is registered to.',
  },
  {
    q: 'How much does it cost?',
    a: `${planPriceSummary()} Each property has its own plan.`,
  },
  {
    q: 'What happens when a plan ends?',
    a: `There is a ${PROPERTY_GRACE_DAYS_LABEL} grace period. If you don't renew in that time, the property is archived and leaves the registry until you renew with a paid plan.`,
  },
  {
    q: 'What should I do if something is stolen?',
    a: 'Open the Reports tab and file a stolen report with where it happened. The property is marked stolen in the registry straight away, so anyone who searches its serial is warned.',
  },
  {
    q: 'Can I transfer ownership?',
    a: "Yes. Contact support with proof of the sale or transfer and we'll help update the ownership record.",
  },
];

async function open(url: string, fallback?: string) {
  try {
    if (await Linking.canOpenURL(url)) return Linking.openURL(url);
    if (fallback) return Linking.openURL(fallback);
    throw new Error('unavailable');
  } catch {
    Alert.alert("Couldn't open that", 'Try again, or reach us another way below.');
  }
}

export default function HelpSupportScreen() {
  return (
    <ScrollBody>
      <Text variant="callout" tone="muted" className="mb-5 mt-2">
        We're here to help with registrations, payments, reports and your account.
      </Text>

      <ListGroup title="Contact us">
        <ListRow
          icon={Mail}
          title="Email support"
          subtitle={SUPPORT_EMAIL}
          onPress={() => open(buildSupportMailto({ subject: 'Support request', body: 'Hi Catcher support,\n\n' }))}
        />
        <ListRow
          icon={MessageCircle}
          iconTone="success"
          title="Chat on WhatsApp"
          subtitle="Message our support team"
          onPress={() =>
            open(
              `whatsapp://send?phone=${WHATSAPP_NUMBER}&text=${encodeURIComponent('Hello, I need help with the Catcher app')}`,
              `https://wa.me/${WHATSAPP_NUMBER}`
            )
          }
        />
        <ListRow icon={Globe} title="Visit the website" subtitle={WEB_BASE_URL.replace(/^https?:\/\//, '')} onPress={() => openWebPage('/')} />
      </ListGroup>

      <SectionHeader title="Common questions" className="mt-2" />
      <Card padded={false}>
        {FAQS.map((faq, index) => (
          <Disclosure key={faq.q} title={faq.q} first={index === 0}>
            <Text variant="callout" tone="muted">
              {faq.a}
            </Text>
          </Disclosure>
        ))}
      </Card>
      <View className="h-4" />
    </ScrollBody>
  );
}
