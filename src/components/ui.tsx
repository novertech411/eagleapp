import { createContext, useContext, type ReactNode } from 'react'
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native'
import { RISK_STYLES, type RiskLevel } from '@/lib/types'

// Eagle Lense brand tokens, from design_handoff_dashboard_redesign/README.md
// and eagle-eye/app/globals.css (--clinic-*).
export const colors = {
  primary: '#6A28A8',
  primaryHover: '#7B36BC',
  primaryPressed: '#561E8C',
  ink: '#1A1426',
  secondary: '#4A4358',
  muted: '#6B6478',
  meta: '#9A93A8',
  canvas: '#F7F6FA',
  surface: '#FFFFFF',
  purpleTint: '#F1E9FA',
  tint: '#F4F1F8',
  line: '#ECE8F2',
  input: '#E2DCEB',
  sidebar: '#2B2140',
  lavender: '#C9A6F0',
  inactive: '#B8B1C5',
  amberBg: '#FFF4DC',
  amberInk: '#8A5A00',
  amberDot: '#E6A100',
  danger: '#DC2626',
  optionSelected: '#F4EEFB',
  ring: '#C9C2D6',
  tableMeta: '#8A8398',
  divider: '#F4F1F8',
  highRiskBg: '#FDE2E2',
  highRiskInk: '#A11D1D',
  highRiskBar: '#D64545',
  warningBorder: '#F5E3B5',
  warningInk: '#5C3D00',
  online: '#3DD68C',
}

export const fonts = {
  heading: 'Poppins_600SemiBold',
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
}

// Purple eagle for light backgrounds (login). Everywhere else sits on the violet header, so use the white one.
export const logo = require('../../assets/logo.png')
export const logoWhite = require('../../assets/logo-white.png')

export function BrandMark({ size = 40 }: { size?: number }) {
  return (
    <View style={styles.brand}>
      <Image source={logo} style={{ width: size * 1.6, height: size }} resizeMode="contain" />
      <View>
        <Text style={styles.brandName}>EAGLE LENSE</Text>
        <Text style={styles.brandSub}>by Eagle Eye Tech Ltd</Text>
      </View>
    </View>
  )
}

// The redesigned buttons share this primitive with the existing sign-in screen.
export const LegacyButtonStyleContext = createContext(false)

export function Button({
  title,
  onPress,
  variant = 'primary',
  disabled,
  loading,
  trailingIcon,
  compact,
  accessibilityLabel,
}: {
  title: string
  onPress: () => void
  variant?: 'primary' | 'secondary'
  disabled?: boolean
  loading?: boolean
  trailingIcon?: (color: string) => ReactNode
  compact?: boolean
  accessibilityLabel?: string
}) {
  const primary = variant === 'primary'
  const legacyStyle = useContext(LegacyButtonStyleContext)
  const inactive = disabled || loading
  const textColor = inactive && !legacyStyle ? colors.tableMeta : primary ? '#fff' : colors.primary
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      disabled={inactive}
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={({ pressed }) => [
        styles.button,
        primary ? styles.buttonPrimary : styles.buttonSecondary,
        pressed && (primary ? { backgroundColor: colors.primaryPressed } : { backgroundColor: colors.tint }),
        primary && legacyStyle && styles.legacyButton,
        compact && styles.buttonCompact,
        inactive && (legacyStyle ? styles.legacyDisabled : styles.buttonDisabled),
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <>
          <Text numberOfLines={compact ? 1 : undefined} adjustsFontSizeToFit={compact}
            style={[styles.buttonText, { color: textColor }, legacyStyle && { fontSize: 15 }, compact && { fontSize: 13 }]}>
            {title}
          </Text>
          {trailingIcon?.(textColor)}
        </>
      )}
    </Pressable>
  )
}

export function Field({ label, optional, containerStyle, style, ...props }: TextInputProps & {
  label: string
  optional?: boolean
  containerStyle?: StyleProp<ViewStyle>
}) {
  return (
    <View style={[styles.field, containerStyle]}>
      <Text style={styles.label}>
        {label}{optional ? <Text style={styles.optional}> (optional)</Text> : null}
      </Text>
      <TextInput accessibilityLabel={label} placeholderTextColor={colors.meta} style={[styles.input, style]} {...props} />
    </View>
  )
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>
}

export function Heading({ children }: { children: ReactNode }) {
  return <Text style={styles.heading}>{children}</Text>
}

export function ErrorText({ children }: { children: ReactNode }) {
  return <Text style={styles.error}>{children}</Text>
}

export function RiskBadge({ risk }: { risk: RiskLevel }) {
  const style = risk === 'high'
    ? { ...RISK_STYLES.high, color: colors.highRiskInk, background: colors.highRiskBg, dot: colors.highRiskBar }
    : RISK_STYLES[risk]
  return (
    <View style={[styles.pill, { backgroundColor: style.background }]}>
      <View style={[styles.dot, { backgroundColor: style.dot }]} />
      <Text style={[styles.pillText, { color: style.color, fontSize: 12 }]}>{style.label}</Text>
    </View>
  )
}

// OD/OS chips, as in the web dashboard's "Eyes" column.
export function EyeChip({ label, included }: { label: string; included: boolean }) {
  return (
    <View style={[styles.chip, !included && styles.chipExcluded, { backgroundColor: included ? colors.sidebar : colors.tint }]}>
      <Text style={[styles.chipText, !included && { fontSize: 11 }, { color: included ? '#fff' : colors.inactive }]}>{label}</Text>
    </View>
  )
}

export function StatusPill({ label, color, background }: { label: string; color: string; background: string }) {
  return (
    <View style={[styles.statusPill, { backgroundColor: background }]}>
      <Text style={[styles.pillText, { color }]}>{label}</Text>
    </View>
  )
}

export function Eyebrow({ children, color = colors.primary }: { children: ReactNode; color?: string }) {
  return <Text style={[styles.eyebrow, { color }]}>{children}</Text>
}

export const styles = StyleSheet.create({
  brand: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  brandName: { fontFamily: fonts.heading, fontSize: 15, letterSpacing: 0.9, color: colors.ink },
  brandSub: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  button: {
    minHeight: 48,
    borderRadius: 12,
    paddingHorizontal: 20,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonPrimary: {
    height: 54,
    borderRadius: 16,
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOpacity: 0.3,
    shadowRadius: 13,
    shadowOffset: { width: 0, height: 12 },
    elevation: 4,
  },
  buttonSecondary: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.input },
  legacyButton: { height: undefined, borderRadius: 12, shadowRadius: 15, shadowOffset: { width: 0, height: 8 } },
  legacyDisabled: { opacity: 0.5 },
  buttonCompact: { height: 40, minHeight: 40, borderRadius: 11, paddingHorizontal: 4, shadowOpacity: 0, elevation: 0 },
  buttonDisabled: { backgroundColor: colors.input, shadowOpacity: 0, elevation: 0 },
  buttonText: { color: '#fff', fontSize: 16, fontFamily: fonts.semibold },
  field: { gap: 6 },
  optional: { fontFamily: fonts.regular, color: colors.meta },
  label: { fontSize: 13, fontFamily: fonts.medium, color: colors.secondary },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.input,
    borderRadius: 10,
    paddingHorizontal: 14,
    fontSize: 15,
    fontFamily: fonts.regular,
    color: colors.ink,
    backgroundColor: colors.surface,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 20,
    gap: 14,
  },
  heading: { fontFamily: fonts.heading, fontSize: 17, color: colors.ink },
  error: { color: colors.danger, fontSize: 14, fontFamily: fonts.regular },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  statusPill: { borderRadius: 999, paddingHorizontal: 9, paddingVertical: 5, flexShrink: 1 },
  eyebrow: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 1.1, textTransform: 'uppercase' },
  pillText: { fontSize: 11, fontFamily: fonts.semibold },
  chip: { borderRadius: 5, paddingHorizontal: 6, paddingVertical: 3 },
  chipExcluded: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 },
  chipText: { fontSize: 10, fontFamily: fonts.semibold },
})
