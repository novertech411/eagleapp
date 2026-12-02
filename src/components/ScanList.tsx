import { router, useFocusEffect } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import type { ReactNode } from 'react'
import { useCallback, useRef, useState } from 'react'
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native'
import { listRecentExaminations, type ExaminationSummary, type ScanFilter } from '@/lib/examinations'
import { eyesLabel, scanStatus, STATUS_PILLS } from '@/lib/report'
import { ErrorText, StatusPill, colors, fonts } from './ui'
import { VioletHeader } from './VioletHeader'

const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' })

function ScanCard({ item }: { item: ExaminationSummary }) {
  const initials = item.patientName.trim().split(/\s+/).slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase()).join('')
  const meta = [
    item.created_at ? dateFormat.format(new Date(item.created_at)) : null,
    `Age ${item.patientAge}`,
    eyesLabel(item.eyes),
  ].filter(Boolean).join(' · ')

  return (
    <Pressable accessibilityRole="button" onPress={() => router.push(`/results/${item.id}`)}
      style={({ pressed }) => [styles.scan, pressed && { backgroundColor: colors.tint }]}>
      <View style={styles.avatar}>
        <Text style={styles.initials}>{initials}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1} style={styles.name}>{item.patientName}</Text>
        <Text style={styles.meta}>{meta}</Text>
      </View>
      <StatusPill {...STATUS_PILLS[scanStatus(item.status, item.riskLevel)]} />
    </Pressable>
  )
}

export function ScanList({ header, controls, limit, filter, onLoad, empty }: {
  header: ReactNode
  controls?: ReactNode
  limit?: number
  filter?: ScanFilter
  onLoad?: () => Promise<void>
  empty: string
}) {
  const [items, setItems] = useState<ExaminationSummary[]>([])
  const [error, setError] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(true)
  const request = useRef(0)

  const load = useCallback(async () => {
    const current = ++request.current
    setRefreshing(true)
    setError(null)
    const [scans, extra] = await Promise.allSettled([listRecentExaminations(limit, filter), onLoad?.()])
    if (current !== request.current) return
    if (scans.status === 'fulfilled') setItems(scans.value)
    else setError('Could not load scans. Pull down to retry.')
    if (scans.status === 'fulfilled' && extra.status === 'rejected') {
      setError('Could not load dashboard totals. Pull down to retry.')
    }
    setRefreshing(false)
  }, [limit, filter, onLoad])

  useFocusEffect(useCallback(() => {
    void load()
    return () => { request.current += 1 }
  }, [load]))

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <View style={styles.item}><ScanCard item={item} /></View>}
        contentContainerStyle={{ paddingBottom: 38 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} tintColor="#fff" colors={[colors.primary]} />}
        ListHeaderComponent={
          <>
            {header}
            {controls || error ? (
              <View style={styles.controls}>
                {controls}
                {error ? <ErrorText>{error}</ErrorText> : null}
              </View>
            ) : <View style={{ height: 22 }} />}
          </>
        }
        ListEmptyComponent={!refreshing && !error ? <Text style={styles.empty}>{empty}</Text> : undefined}
      />
    </View>
  )
}

export function TabHeader({ title }: { title: string }) {
  return (
    <VioletHeader variant="collapsed" style={{ minHeight: 56, justifyContent: 'flex-end' }}>
      <Text accessibilityRole="header" style={styles.title}>{title}</Text>
    </VioletHeader>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  controls: { paddingTop: 22, paddingHorizontal: 20, paddingBottom: 12, gap: 12 },
  item: { marginHorizontal: 20, marginBottom: 12 },
  title: { color: '#fff', fontFamily: fonts.heading, fontSize: 16 },
  scan: {
    flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface,
    borderRadius: 16, borderColor: colors.line, borderWidth: 1, padding: 14,
  },
  avatar: {
    width: 42, height: 42, borderRadius: 21, backgroundColor: colors.purpleTint,
    alignItems: 'center', justifyContent: 'center',
  },
  initials: { fontFamily: fonts.semibold, fontSize: 14, color: colors.primary },
  name: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink, textTransform: 'capitalize' },
  meta: { fontSize: 12, color: colors.meta, fontFamily: fonts.regular, marginTop: 2 },
  empty: { paddingHorizontal: 20, fontFamily: fonts.regular, color: colors.muted, textAlign: 'center' },
})
