import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { ScanList, TabHeader } from '@/components/ScanList'
import { colors, fonts } from '@/components/ui'
import type { ScanFilter } from '@/lib/examinations'

const filters = [
  { value: undefined, label: 'All' },
  { value: 'referred', label: 'Referred' },
  { value: 'analysed', label: 'Analysed' },
  { value: 'awaiting', label: 'Awaiting review' },
] as const

export default function ScansScreen() {
  const [filter, setFilter] = useState<ScanFilter>()
  return (
    <ScanList key={filter ?? 'all'} header={<TabHeader title="Scans" />} filter={filter}
      empty={filter ? 'No scans match this filter.' : 'No scans yet. Tap the eye button to start one.'}
      controls={
        <View style={styles.filters}>
          {filters.map(({ value, label }) => {
            const selected = filter === value
            return (
              <Pressable key={label} accessibilityRole="button" accessibilityState={{ selected }}
                onPress={() => setFilter(value)} style={[styles.chip, selected && styles.selected]}>
                <Text style={[styles.label, selected && styles.active]}>{label}</Text>
              </Pressable>
            )
          })}
        </View>
      }
    />
  )
}

const styles = StyleSheet.create({
  filters: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: colors.tint, borderRadius: 10, padding: 3 },
  chip: { flexGrow: 1, paddingHorizontal: 7, paddingVertical: 8, alignItems: 'center', borderRadius: 8 },
  selected: { backgroundColor: colors.surface },
  label: { fontFamily: fonts.medium, fontSize: 12, color: colors.secondary },
  active: { fontFamily: fonts.semibold, color: colors.ink },
})
