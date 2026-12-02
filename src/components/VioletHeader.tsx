import type { LucideIcon } from 'lucide-react-native'
import { ArrowLeft, Settings } from 'lucide-react-native'
import { router } from 'expo-router'
import type { ReactNode } from 'react'
import { useState } from 'react'
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Circle, Defs, Pattern, RadialGradient, Rect, Stop } from 'react-native-svg'
import { colors, fonts } from './ui'

export function VioletHeader({ variant, children, style }: {
  variant: 'expanded' | 'collapsed'
  children: ReactNode
  style?: StyleProp<ViewStyle>
}) {
  const { top } = useSafeAreaInsets()
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 })
  const expanded = variant === 'expanded'
  const radius = expanded ? 28 : 24

  return (
    <View
      onLayout={({ nativeEvent: { layout } }) => setSize({ width: layout.width, height: layout.height })}
      style={[styles.header, {
        paddingTop: top,
        paddingBottom: expanded ? 24 : 16,
        borderBottomLeftRadius: radius,
        borderBottomRightRadius: radius,
      }, style]}
    >
      {width > 0 && height > 0 ? (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Svg width={width} height={height}>
            <Defs>
              <Pattern id="dots" width={14} height={14} patternUnits="userSpaceOnUse">
                <Circle cx={7} cy={7} r={1} fill="#fff" opacity={0.07} />
              </Pattern>
              <RadialGradient id="topGlow" cx={width} cy={0} rx={320} ry={220} gradientUnits="userSpaceOnUse">
                <Stop offset={0} stopColor={colors.primary} stopOpacity={0.55} />
                <Stop offset={0.7} stopColor={colors.primary} stopOpacity={0} />
              </RadialGradient>
              {expanded ? (
                <RadialGradient id="bottomGlow" cx={0} cy={height} rx={260} ry={180} gradientUnits="userSpaceOnUse">
                  <Stop offset={0} stopColor={colors.primary} stopOpacity={0.25} />
                  <Stop offset={0.7} stopColor={colors.primary} stopOpacity={0} />
                </RadialGradient>
              ) : null}
            </Defs>
            {expanded ? <Rect width={width} height={height} fill="url(#bottomGlow)" /> : null}
            <Rect width={width} height={height} fill="url(#topGlow)" />
            <Rect width={width} height={height} fill="url(#dots)" />
            {Array.from({ length: Math.floor((Math.hypot(width, height) + 0.5) / 23) }, (_, i) => (
              <Circle key={i} cx={width * 1.05} cy={-height * 0.1} r={22.5 + i * 23}
                fill="none" stroke={colors.lavender} strokeWidth={1} opacity={0.09} />
            ))}
          </Svg>
        </View>
      ) : null}
      {children}
    </View>
  )
}

export function HeaderIconButton({ icon: Icon, onPress, accessibilityLabel }: {
  icon: LucideIcon
  onPress: () => void
  accessibilityLabel: string
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel}
      hitSlop={4} onPress={onPress} style={({ pressed }) => [styles.icon, pressed && { opacity: 0.7 }]}>
      <Icon color="#fff" size={18} strokeWidth={1.8} />
    </Pressable>
  )
}

export function HeaderNavigation({ title }: { title?: string }) {
  return (
    <View style={styles.navigation}>
      <HeaderIconButton icon={ArrowLeft} accessibilityLabel="Back" onPress={() => router.back()} />
      {title ? <Text accessibilityRole="header" style={styles.title}>{title}</Text> : null}
      <HeaderIconButton icon={Settings} accessibilityLabel="Settings" onPress={() => router.navigate('/profile')} />
    </View>
  )
}

export function GlassTile({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.glass, style]}>{children}</View>
}

const styles = StyleSheet.create({
  header: { backgroundColor: colors.sidebar, overflow: 'hidden', paddingHorizontal: 20, gap: 18 },
  navigation: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontFamily: fonts.heading, fontSize: 16, color: '#fff' },
  icon: {
    width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  glass: { backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', borderRadius: 16 },
})
