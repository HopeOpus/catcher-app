import React, { useState } from 'react';
import { Share, View } from 'react-native';
import { Image } from 'expo-image';
import { ExternalLink, Share2 } from 'lucide-react-native';
import { Button, Card, Text } from '@/components/ui';
import { openWebPage, WEB_BASE_URL } from '@/lib/web-links';

type Props = { slug: string; propertyName: string };

/** The QR code that opens a property's public verification page. */
export function PropertyQrCard({ slug, propertyName }: Props) {
  const [failed, setFailed] = useState(false);
  const path = `/verify/${encodeURIComponent(slug)}`;
  const url = `${WEB_BASE_URL}${path}`;

  return (
    <Card>
      {/* Stays white in dark mode so scanners can read the code. */}
      <View className="items-center self-center rounded-2xl bg-white p-3">
        {failed ? (
          <View className="items-center justify-center" style={{ width: 200, height: 200 }}>
            <Text variant="footnote" className="text-center" style={{ color: '#0F2651' }}>
              Couldn’t load the QR code
            </Text>
            <Button label="Try again" variant="ghost" size="sm" onPress={() => setFailed(false)} />
          </View>
        ) : (
          <Image
            source={{ uri: `${url}/qr` }}
            style={{ width: 200, height: 200 }}
            contentFit="contain"
            onError={() => setFailed(true)}
            accessibilityLabel={`QR code for ${propertyName}`}
          />
        )}
      </View>
      <Text variant="footnote" tone="muted" className="mt-3 text-center">
        Scan to open this property’s verification page. It doesn’t show your personal details.
      </Text>
      <View className="mt-4" style={{ gap: 10 }}>
        <Button
          label="Share verification link"
          icon={Share2}
          variant="secondary"
          fullWidth
          onPress={() => Share.share({ message: `${propertyName} on Catcher: ${url}` }).catch(() => {})}
        />
        <Button label="View verification page" icon={ExternalLink} variant="ghost" fullWidth onPress={() => openWebPage(path)} />
      </View>
    </Card>
  );
}
