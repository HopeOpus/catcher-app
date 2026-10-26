import React, { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import { Calendar, MapPin, Plus, Search, ShieldCheck, Siren } from 'lucide-react-native';
import {
  Badge,
  Card,
  EmptyState,
  ErrorState,
  FilterChips,
  IconButton,
  Input,
  PageHeader,
  Screen,
  ScrollBody,
  Skeleton,
  Text,
} from '@/components/ui';
import { useGetStolenReports } from '@/services/api-hooks';
import { reportStatusUi } from '@/lib/status-ui';
import { formatDate } from '@/lib/utils';
import { useThemedColors } from '@/hooks/useThemedColors';
import type { StolenReportRecord } from '@/types/mobile-api';

type Filter = 'all' | 'open' | 'Reported' | 'UnderInvestigation' | 'Resolved';

function ReportCard({ report }: { report: StolenReportRecord }) {
  const { colors } = useThemedColors();
  const status = reportStatusUi(report.status, report.status_label);

  return (
    <Card>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${report.property_name}, ${status.label}`}
        onPress={() => router.push(`/items/${report.property_id}`)}
        className="active:opacity-80"
      >
        <View className="flex-row items-start justify-between" style={{ gap: 12 }}>
          <View className="flex-1">
            <Text variant="heading" numberOfLines={2}>
              {report.property_name}
            </Text>
            <Text variant="footnote" tone="muted" className="mt-0.5" selectable>
              Serial {report.serial_number}
            </Text>
          </View>
          <Badge label={status.label} tone={status.tone} />
        </View>

        <View className="mt-3" style={{ gap: 6 }}>
          <View className="flex-row items-start" style={{ gap: 8 }}>
            <MapPin size={15} color={colors.mutedForeground} style={{ marginTop: 2 }} />
            <Text variant="callout" className="flex-1">
              {report.location}
            </Text>
          </View>
          <View className="flex-row items-center" style={{ gap: 8 }}>
            <Calendar size={15} color={colors.mutedForeground} />
            <Text variant="callout" tone="muted">
              Reported {formatDate(report.date_reported)}
            </Text>
          </View>
        </View>

        {report.description ? (
          <Text variant="callout" tone="muted" className="mt-3" numberOfLines={3}>
            {report.description}
          </Text>
        ) : null}

        {report.evidence_urls.length > 0 ? (
          <View className="mt-3 flex-row" style={{ gap: 8 }}>
            {report.evidence_urls.slice(0, 4).map((uri) => (
              <Image key={uri} source={{ uri }} style={{ width: 56, height: 56, borderRadius: 10 }} contentFit="cover" />
            ))}
          </View>
        ) : null}
      </Pressable>
    </Card>
  );
}

export default function ReportsScreen() {
  const [filter, setFilter] = useState<Filter>('open');
  const [query, setQuery] = useState('');
  const reportsQuery = useGetStolenReports();
  const reports = useMemo(() => reportsQuery.data?.data ?? [], [reportsQuery.data]);
  const openCount = reports.filter((report) => report.status !== 'Resolved').length;

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return reports.filter((report) => {
      if (filter === 'open' && report.status === 'Resolved') return false;
      if (filter !== 'all' && filter !== 'open' && report.status !== filter) return false;
      if (!needle) return true;
      return [report.property_name, report.serial_number, report.location, report.description, report.status_label]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(needle));
    });
  }, [reports, filter, query]);

  return (
    <Screen>
      <ScrollBody refreshing={reportsQuery.isRefetching} onRefresh={() => reportsQuery.refetch()}>
        <PageHeader
          title="Stolen reports"
          subtitle="Track theft cases you've filed and their investigation status."
          actions={<IconButton icon={Plus} label="Report a stolen item" variant="primary" onPress={() => router.push('/reports/new')} />}
        />

        {reportsQuery.data?.error ? (
          <ErrorState title="Couldn't load your reports" onRetry={() => reportsQuery.refetch()} className="mb-4" />
        ) : null}

        {reports.length > 0 ? (
          <>
            <Input
              icon={Search}
              value={query}
              onChangeText={setQuery}
              placeholder="Property, serial or location"
              returnKeyType="search"
              autoCorrect={false}
              clearButtonMode="while-editing"
              containerClassName="mb-3"
            />
            <FilterChips<Filter>
              className="mb-5"
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'open', label: 'Open', count: openCount },
                { value: 'all', label: 'All', count: reports.length },
                { value: 'Reported', label: 'Reported' },
                { value: 'UnderInvestigation', label: 'Under investigation' },
                { value: 'Resolved', label: 'Resolved' },
              ]}
            />
          </>
        ) : null}

        {reportsQuery.isLoading ? (
          <View style={{ gap: 12 }}>
            {[0, 1].map((index) => (
              <Card key={index} style={{ gap: 10 }}>
                <Skeleton width="55%" height={18} />
                <Skeleton width="35%" height={13} />
                <Skeleton width="80%" height={13} />
              </Card>
            ))}
          </View>
        ) : reports.length === 0 ? (
          <EmptyState
            icon={ShieldCheck}
            title="No stolen reports"
            message="If one of your registered items goes missing, report it here so buyers checking the registry are warned."
            actionLabel="Report a stolen item"
            actionIcon={Siren}
            onAction={() => router.push('/reports/new')}
          />
        ) : visible.length === 0 ? (
          <EmptyState
            icon={Search}
            title="No matching reports"
            message="Try a different search or change the status filter."
          />
        ) : (
          <View style={{ gap: 12 }}>
            {visible.map((report) => (
              <ReportCard key={report.id} report={report} />
            ))}
          </View>
        )}
      </ScrollBody>
    </Screen>
  );
}
