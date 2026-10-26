import React from 'react';
import { ScrollView, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { FileX } from 'lucide-react-native';
import { Banner, EmptyState, ScrollBody, Text } from '@/components/ui';
import { getLegalDocument, type LegalBlock } from '@/lib/legal';

const CALLOUT_TONE = { info: 'info', warning: 'warning', critical: 'destructive', positive: 'success' } as const;

function Block({ block }: { block: LegalBlock }) {
  switch (block.kind) {
    case 'paragraph':
      return (
        <Text variant="body" className="mb-3" selectable>
          {block.text}
        </Text>
      );
    case 'list':
    case 'ordered':
      return (
        <View className="mb-3" style={{ gap: 8 }}>
          {block.items.map((item, index) => (
            <View key={index} className="flex-row" style={{ gap: 10 }}>
              <Text variant="body" tone="muted" style={{ minWidth: 18, fontVariant: ['tabular-nums'] }}>
                {block.kind === 'ordered' ? `${index + 1}.` : '•'}
              </Text>
              <Text variant="body" className="flex-1" selectable>
                {item}
              </Text>
            </View>
          ))}
        </View>
      );
    case 'definitions':
      return (
        <View className="mb-3" style={{ gap: 10 }}>
          {block.items.map((item) => (
            <View key={item.term}>
              <Text variant="subhead">{item.term}</Text>
              <Text variant="body" tone="muted" className="mt-0.5" selectable>
                {item.text}
              </Text>
            </View>
          ))}
        </View>
      );
    case 'callout':
      return <Banner tone={CALLOUT_TONE[block.tone]} title={block.title} message={block.text} className="mb-4" />;
    case 'table':
      return (
        <View className="mb-4">
          {block.caption ? (
            <Text variant="footnote" tone="muted" className="mb-2">
              {block.caption}
            </Text>
          ) : null}
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View className="overflow-hidden rounded-xl border border-border">
              <View className="flex-row bg-muted">
                {block.columns.map((column) => (
                  <Text key={column} variant="footnote" className="w-40 px-3 py-2 font-semibold">
                    {column}
                  </Text>
                ))}
              </View>
              {block.rows.map((row, rowIndex) => (
                <View key={rowIndex} className="flex-row border-t border-border bg-card">
                  {row.map((cell, cellIndex) => (
                    <Text key={cellIndex} variant="footnote" className="w-40 px-3 py-2" selectable>
                      {cell}
                    </Text>
                  ))}
                </View>
              ))}
            </View>
          </ScrollView>
        </View>
      );
    default:
      return null;
  }
}

export default function LegalDocumentScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const document = getLegalDocument(slug);

  if (!document) {
    return (
      <ScrollBody>
        <EmptyState className="mt-6" icon={FileX} title="Document not found" actionLabel="All policies" onAction={() => router.replace('/legal')} />
      </ScrollBody>
    );
  }

  return (
    <ScrollBody>
      <Stack.Screen options={{ title: document.shortTitle }} />
      <Text variant="title" className="mt-2" accessibilityRole="header">
        {document.title}
      </Text>
      <Text variant="footnote" tone="muted" className="mt-2">
        Effective {document.effectiveDate} · Updated {document.lastUpdated} · v{document.version}
      </Text>
      <Text variant="body" className="mb-2 mt-5" selectable>
        {document.intro}
      </Text>
      {document.sections.map((section) => (
        <View key={section.id} className="mt-6">
          <Text variant="heading" className="mb-3" accessibilityRole="header">
            {section.heading}
          </Text>
          {section.blocks.map((block, index) => (
            <Block key={index} block={block} />
          ))}
        </View>
      ))}
    </ScrollBody>
  );
}
