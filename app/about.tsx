import React from 'react';
import { Linking, View } from 'react-native';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { AtSign, FileText, Globe, Mail } from 'lucide-react-native';
import { CatcherMark } from '@/components/brand/CatcherMark';
import { ListGroup, ListRow, ScrollBody, Text } from '@/components/ui';
import { SUPPORT_EMAIL } from '@/lib/support';
import { WEB_BASE_URL, openWebPage } from '@/lib/web-links';

export default function AboutScreen() {
  return (
    <ScrollBody>
      <View className="mb-8 mt-6 items-center">
        <CatcherMark size={64} />
        <Text variant="title" className="mt-4">
          Catcher
        </Text>
        <Text variant="callout" tone="muted" className="mt-1">
          Protects what matters most
        </Text>
      </View>

      <Text variant="body" className="mb-3">
        Catcher is a trusted registry for valuables. We help you register, verify and protect your belongings, and the
        transparency that creates deters theft and fraud.
      </Text>
      <Text variant="body" tone="muted" className="mb-8">
        Owners register items with their serial numbers to create an ownership record. Buyers search the registry before
        they pay. When something is stolen, the owner reports it and the registry warns everyone who checks.
      </Text>

      <ListGroup title="Get in touch">
        <ListRow icon={Mail} title="Email" subtitle={SUPPORT_EMAIL} onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`)} />
        <ListRow icon={Globe} title="Website" subtitle={WEB_BASE_URL.replace(/^https?:\/\//, '')} onPress={() => openWebPage('/')} />
        <ListRow icon={AtSign} title="Instagram" subtitle="@catchertechglobal" onPress={() => Linking.openURL('https://www.instagram.com/catchertechglobal')} />
      </ListGroup>

      <ListGroup>
        <ListRow icon={FileText} title="Terms & policies" onPress={() => router.push('/legal')} />
      </ListGroup>

      <Text variant="caption" tone="muted" className="text-center">
        Version {Constants.expoConfig?.version ?? '1.0.0'}
      </Text>
    </ScrollBody>
  );
}
