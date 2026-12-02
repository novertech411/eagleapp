import { router } from 'expo-router'
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs'
import { Eye, FileText, LayoutGrid, List, User } from 'lucide-react-native'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { colors, fonts } from '@/components/ui'

const tabs = {
  index: { label: 'Home', icon: LayoutGrid },
  scans: { label: 'Scans', icon: List },
  results: { label: 'Results', icon: FileText },
  profile: { label: 'Profile', icon: User },
}

function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const { bottom } = useSafeAreaInsets()
  function renderTab(name: keyof typeof tabs) {
    const { icon: Icon, label } = tabs[name]
    const route = state.routes.find((item) => item.name === name)
    if (!route) return null
    const selected = state.routes[state.index].key === route.key
    const color = selected ? colors.primary : colors.meta

    return (
      <Pressable accessibilityRole="tab" accessibilityState={{ selected }} style={styles.slot}
        onPress={() => {
          const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true })
          if (!selected && !event.defaultPrevented) navigateToTab(route.key)
        }}
        onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
      >
        <Icon size={22} color={color} strokeWidth={1.8} />
        <Text style={{ fontSize: 10, color, fontFamily: selected ? fonts.semibold : fonts.medium }}>{label}</Text>
      </Pressable>
    )
  }

  return (
    <View pointerEvents="box-none" style={styles.raisedArea}>
      <View style={[styles.bar, { paddingBottom: bottom, height: 64 + bottom }]}>
        {renderTab('index')}
        {renderTab('scans')}
        <View style={styles.slot} />
        {renderTab('results')}
        {renderTab('profile')}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="New scan"
        onPress={() => router.push('/new')}
        style={({ pressed }) => [styles.scan, pressed && { backgroundColor: colors.primaryPressed }]}
      >
        <Eye size={22} strokeWidth={1.8} color="#fff" />
      </Pressable>
    </View>
  )
}

export default function TabLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false, animation: 'none' }} tabBar={(props) => <TabBar {...props} />}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="scans" />
      <Tabs.Screen name="results" />
      <Tabs.Screen name="profile" />
    </Tabs>
  )
}

const styles = StyleSheet.create({
  // Keep the raised portion inside its parent so the entire button receives taps.
  raisedArea: { paddingTop: 26, marginTop: -26, alignItems: 'center', zIndex: 1 },
  bar: { alignSelf: 'stretch', backgroundColor: colors.surface,
    flexDirection: 'row', borderTopWidth: 1, borderTopColor: colors.line },
  slot: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4 },
  scan: {
    width: 56, height: 56, borderRadius: 18, backgroundColor: colors.primary, position: 'absolute', top: 0,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: colors.primary, shadowOpacity: 0.35, shadowRadius: 12,
    shadowOffset: { width: 0, height: 10 }, elevation: 8,
  },
})
