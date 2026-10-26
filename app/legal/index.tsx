import React from 'react';
import { router } from 'expo-router';
import { FileText } from 'lucide-react-native';
import { ListGroup, ListRow, ScrollBody, Text } from '@/components/ui';
import { LEGAL_DOCUMENTS, LEGAL_LAST_UPDATED } from '@/lib/legal';

export default function LegalIndexScreen() {
  return (
    <ScrollBody>
      <Text variant="callout" tone="muted" className="mb-5 mt-2">
        The agreements and policies that govern your use of Catcher on the web and in this app. Last updated {LEGAL_LAST_UPDATED}.
      </Text>
      <ListGroup>
        {LEGAL_DOCUMENTS.map((document) => (
          <ListRow
            key={document.slug}
            icon={FileText}
            title={document.title}
            subtitle={document.summary}
            onPress={() => router.push(`/legal/${document.slug}`)}
          />
        ))}
      </ListGroup>
    </ScrollBody>
  );
}
