import { router } from 'expo-router'
import { useCallback, useRef, useState } from 'react'
import { Image, Pressable, StyleSheet, Text, View } from 'react-native'
import { ScanList } from '@/components/ScanList'
import { GlassTile, VioletHeader } from '@/components/VioletHeader'
import { colors, fonts, logoWhite } from '@/components/ui'
import { getDashboardStats } from '@/lib/examinations'
import { clinicNameFor, displayNameFor } from '@/lib/profile'
import { useProfile } from '@/lib/profile-context'
import { useSession } from '@/lib/session'

export default function HomeScreen() {
  const [stats, setStats] = useState<Awaited<ReturnType<typeof getDashboardStats>> | null>(null)
  const statsRequest = useRef(0)
  const refreshStats = useCallback(async () => {
    const current = ++statsRequest.current
    const next = await getDashboardStats()
    if (current === statsRequest.current) setStats(next)
  }, [])
  const { profile } = useProfile()
  const { session } = useSession()
  const displayName = displayNameFor(profile, session?.user.email)
  const tiles = [
    ['Total scans', stats?.total],
    ['Awaiting review', stats?.awaiting],
    ['Today', stats?.completedToday],
    ['Referrals', stats?.referrals],
  ] as const

  return (
    <ScanList limit={5} onLoad={refreshStats} empty="No scans yet. Tap the eye button to start one."
      header={
        <VioletHeader variant="expanded">
          <View style={styles.row}>
            <Image
              source={logoWhite}
              resizeMode="contain"
              style={styles.logo}
              accessibilityLabel="Eagle Lense"
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.greeting}>Good morning, {displayName}</Text>
              <Text style={styles.clinic}>{clinicNameFor(profile)}</Text>
            </View>
          </View>
          <View style={{ gap: 10 }}>
            {[tiles.slice(0, 2), tiles.slice(2)].map((row, i) => (
              <View key={i} style={styles.gridRow}>
                {row.map(([label, value]) => (
                  <GlassTile key={label} style={styles.tile}>
                    <Text style={styles.label}>{label}</Text>
                    <Text style={styles.value}>{value ?? '–'}</Text>
                  </GlassTile>
                ))}
              </View>
            ))}
          </View>
        </VioletHeader>
      }
      controls={
        <View style={[styles.row, { justifyContent: 'space-between' }]}>
          <Text accessibilityRole="header" style={styles.heading}>Recent scans</Text>
          <Pressable accessibilityRole="link" onPress={() => router.navigate('/scans')} hitSlop={8}>
            <Text style={styles.link}>See all</Text>
          </Pressable>
        </View>
      }
    />
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  // Same 36pt height as the design's logo tile; width follows the eagle's aspect ratio.
  logo: { width: 58, height: 36 },
  greeting: { fontFamily: fonts.regular, fontSize: 12, color: 'rgba(255,255,255,0.60)' },
  clinic: { fontFamily: fonts.heading, fontSize: 16, color: '#fff' },
  gridRow: { flexDirection: 'row', gap: 10 },
  tile: { flex: 1, paddingVertical: 14, paddingHorizontal: 16 },
  label: { fontFamily: fonts.medium, fontSize: 12, color: 'rgba(255,255,255,0.66)' },
  value: { fontFamily: fonts.heading, fontSize: 28, color: '#fff' },
  heading: { fontFamily: fonts.heading, fontSize: 17, color: colors.ink },
  link: { fontFamily: fonts.medium, fontSize: 13, color: colors.primary },
})
