/* eslint-disable react-hooks/refs -- Submission status renders progress from the existing retry ref. */
import { router } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { ArrowRight, Camera, Check, Image as Gallery } from 'lucide-react-native'
import { useEffect, useRef, useState } from 'react'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { AccessibilityInfo, Animated, Image, Platform, Pressable, StyleSheet, Text, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native'
import { Button, Card, ErrorText, EyeChip, Field, Heading, colors, fonts } from '@/components/ui'
import { HeaderNavigation, VioletHeader } from '@/components/VioletHeader'
import {
  submitExamination,
  validateExamination,
  type NewExamination,
  type SubmitProgress,
} from '@/lib/examinations'
import { pickImage, type CapturedImage } from '@/lib/images'
import { DISEASES, type EyeLabel } from '@/lib/types'

const EYES: { value: EyeLabel; label: string; chip: string }[] = [
  { value: 'right', label: 'Right eye', chip: 'OD' },
  { value: 'left', label: 'Left eye', chip: 'OS' },
]

export default function NewExaminationScreen() {
  const [form, setForm] = useState<NewExamination>({
    name: '',
    age: '',
    phone: '',
    symptoms: '',
    consent: false,
    disease: 'glaucoma',
    images: {},
  })
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const progress = useRef<SubmitProgress>({ savedEyes: [] })
  // Keep the details fixed for retries after the examination has been created.
  const locked = status !== null || progress.current.examinationId !== undefined

  const update = <K extends keyof NewExamination>(key: K, value: NewExamination[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }))

  async function capture(eye: EyeLabel, source: 'camera' | 'library') {
    setError(null)
    try {
      const image = await pickImage(source)
      if (image) setForm((prev) => ({ ...prev, images: { ...prev.images, [eye]: image } }))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not get the image.')
    }
  }

  async function submit() {
    const invalid = validateExamination(form)
    if (invalid) {
      setError(invalid)
      return
    }
    setError(null)
    setStatus('Saving…')
    const result = await submitExamination(form, progress.current, setStatus)
    setStatus(null)
    if ('error' in result) {
      setError(result.error)
      return
    }
    router.replace(`/results/${result.examinationId}`)
  }

  const { bottom } = useSafeAreaInsets()
  const [scroll] = useState(() => new Animated.Value(0))
  const [knob] = useState(() => new Animated.Value(0))
  const [title, setTitle] = useState({ y: 0, height: 0 })
  const [compactHeight, setCompactHeight] = useState(0)
  const [footerHeight, setFooterHeight] = useState(0)
  const [overlayVisible, setOverlayVisible] = useState(false)
  const [reduceMotion, setReduceMotion] = useState(false)

  useEffect(() => {
    let mounted = true
    void AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (mounted) setReduceMotion(enabled)
    })
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion)
    return () => {
      mounted = false
      subscription.remove()
    }
  }, [])

  useEffect(() => {
    const animation = Animated.timing(knob, {
      toValue: form.consent ? 18 : 0,
      duration: reduceMotion ? 0 : 150,
      useNativeDriver: true,
    })
    animation.start()
    return () => animation.stop()
  }, [form.consent, knob, reduceMotion])

  const measured = title.height > 0 && compactHeight > 0
  const collapseStart = Math.max(0, title.y - compactHeight)
  const collapseEnd = collapseStart + Math.max(1, title.height)
  const inputRange = [collapseStart, collapseEnd]
  const opacity = !measured ? 0 : reduceMotion ? Number(overlayVisible) : scroll.interpolate({
    inputRange, extrapolate: 'clamp', outputRange: [0, 1],
  })
  const translateY = !measured || reduceMotion ? 0 : scroll.interpolate({
    inputRange, extrapolate: 'clamp', outputRange: [-12, 0],
  })
  const bottomPadding = Platform.OS === 'ios' ? Math.max(34, bottom) : bottom

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <Animated.ScrollView
        contentContainerStyle={{ paddingBottom: footerHeight }}
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scroll } } }], {
          useNativeDriver: true,
          listener: (event) => {
            const y = (event as NativeSyntheticEvent<NativeScrollEvent>).nativeEvent.contentOffset.y
            const visible = measured && (reduceMotion ? y >= collapseEnd : y > collapseStart)
            if (visible !== overlayVisible) setOverlayVisible(visible)
          },
        })}
      >
        <VioletHeader variant="expanded">
          <HeaderNavigation />
          <View onLayout={({ nativeEvent: { layout } }) => setTitle((previous) => ({ ...previous, y: layout.y }))}>
            <Text accessibilityRole="header" style={styles.title}
              onLayout={({ nativeEvent: { layout } }) => setTitle((previous) => ({ ...previous, height: layout.height }))}>
              New scan
            </Text>
            <Text style={styles.subtitle}>Patient details, screening type, then both eyes.</Text>
          </View>
        </VioletHeader>
        <View style={styles.container}>
          <Card style={styles.card}>
            <Heading>Patient</Heading>
            <Field label="Full name" style={styles.input} value={form.name}
              onChangeText={(v) => update('name', v)} editable={!locked} />
            <View style={styles.columns}>
              <Field label="Age" containerStyle={{ width: 96 }} style={styles.input} value={form.age}
                onChangeText={(v) => update('age', v.replace(/[^0-9]/g, ''))}
                keyboardType="number-pad" maxLength={3} editable={!locked} />
              <Field label="Phone" optional containerStyle={{ flex: 1 }} style={styles.input} value={form.phone}
                onChangeText={(v) => update('phone', v)} keyboardType="phone-pad" editable={!locked} />
            </View>
            <Field label="Symptoms / notes" optional style={[styles.input, styles.notes]} value={form.symptoms}
              onChangeText={(v) => update('symptoms', v)} multiline editable={!locked} />
          </Card>

          <Card style={styles.card}>
            <Heading>Screen for</Heading>
            {DISEASES.map((disease) => {
              const selected = form.disease === disease.value
              return (
                <Pressable key={disease.value} accessibilityRole="radio" accessibilityState={{ checked: selected, disabled: locked }}
                  disabled={locked} onPress={() => update('disease', disease.value)}
                  style={[styles.option, selected && styles.optionSelected]}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.optionTitle}>{disease.label}</Text>
                    <Text style={styles.optionDescription}>{disease.description}</Text>
                  </View>
                  <View style={[styles.radio, selected && styles.radioSelected]}>
                    {selected ? <Check size={14} color="#fff" strokeWidth={2} /> : null}
                  </View>
                </Pressable>
              )
            })}
          </Card>

          <Card style={styles.card}>
            <View style={{ gap: 6 }}>
              <Heading>Retinal images</Heading>
              <Text style={styles.hint}>
                Hold steady with the optic disc in view. Blurry or dark photos are flagged by the quality check.
              </Text>
            </View>
            <View style={styles.columns}>
              {EYES.map((eye) => {
                const saved = progress.current.savedEyes.includes(eye.value)
                const disabled = saved || status !== null
                return (
                  <View key={eye.value} style={styles.eye}>
                    <View style={styles.labelRow}>
                      <EyeChip label={eye.chip} included />
                      <Text style={styles.eyeLabel}>{eye.label}</Text>
                    </View>
                    <EyePreview image={form.images[eye.value]} saved={saved} label={eye.label} />
                    <View style={styles.eyeButtons}>
                      <View style={{ flex: 1 }}>
                        <Button compact title="Camera" accessibilityLabel={`${eye.label} camera`} onPress={() => capture(eye.value, 'camera')} disabled={disabled} />
                      </View>
                      <Pressable accessibilityRole="button" accessibilityLabel={`${eye.label} gallery`}
                        accessibilityState={{ disabled }} disabled={disabled}
                        onPress={() => capture(eye.value, 'library')}
                        style={({ pressed }) => [styles.gallery, pressed && { backgroundColor: colors.tint }, disabled && { opacity: 0.5 }]}>
                        <Gallery size={17} strokeWidth={1.8} color={colors.primary} />
                      </Pressable>
                    </View>
                  </View>
                )
              })}
            </View>
          </Card>

          <Pressable accessibilityRole="switch" accessibilityState={{ checked: form.consent, disabled: locked }}
            disabled={locked} onPress={() => update('consent', !form.consent)} style={styles.consent}>
            <View style={[styles.toggle, form.consent && { backgroundColor: colors.primary }]}>
              <Animated.View style={[styles.knob, { transform: [{ translateX: knob }] }]} />
            </View>
            <Text style={styles.consentText}>
              The patient has consented to screening and to their images being stored.
            </Text>
          </Pressable>
        </View>
      </Animated.ScrollView>

      <Animated.View style={[styles.overlay, { opacity, transform: [{ translateY }] }]}
        pointerEvents={overlayVisible ? 'auto' : 'none'}
        accessibilityElementsHidden={!overlayVisible} importantForAccessibility={overlayVisible ? 'auto' : 'no-hide-descendants'}
        onLayout={({ nativeEvent: { layout } }) => setCompactHeight(layout.height)}>
        <VioletHeader variant="collapsed">
          <HeaderNavigation title="New scan" />
        </VioletHeader>
      </Animated.View>

      <View style={[styles.footer, { paddingBottom: 12 + bottomPadding }]}
        onLayout={({ nativeEvent: { layout } }) => setFooterHeight(layout.height)}>
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Svg width="100%" height="100%">
            <Defs>
              <LinearGradient id="footerFade" x1="0%" y1="0%" x2="0%" y2="100%">
                <Stop offset={0} stopColor={colors.canvas} stopOpacity={0} />
                <Stop offset={0.28} stopColor={colors.canvas} />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#footerFade)" />
          </Svg>
        </View>
        {error ? <ErrorText>{error}</ErrorText> : null}
        {status ? <Text style={styles.hint} accessibilityLiveRegion="polite">{status}</Text> : null}
        <Button title={progress.current.examinationId ? 'Retry submit' : 'Submit for screening'}
          onPress={submit} loading={status !== null}
          disabled={!form.consent || !(form.images.right || form.images.left)}
          trailingIcon={(color) => <ArrowRight color={color} size={18} strokeWidth={1.8} />} />
      </View>
    </View>
  )
}

function EyePreview({ image, saved, label }: { image?: CapturedImage; saved: boolean; label: string }) {
  const [size, setSize] = useState(0)
  return (
    <View style={styles.preview} onLayout={({ nativeEvent: { layout } }) => setSize(layout.width)}>
      {image ? (
        <Image source={{ uri: image.uri }} accessibilityLabel={`${label} preview`}
          style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]} resizeMode="cover" />
      ) : (
        <>
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <Svg width={size} height={size}>
              {Array.from({ length: Math.floor(size / 22) }, (_, i) => (
                <Circle key={i} cx={size / 2} cy={size / 2} r={10.5 + i * 11} fill="none"
                  stroke={colors.lavender} strokeWidth={1} opacity={0.12} />
              ))}
            </Svg>
          </View>
          <Camera color={colors.lavender} strokeWidth={1.8} size={26} />
        </>
      )}
      {saved ? (
        <View style={styles.saved} accessible accessibilityLabel="Uploaded">
          <Check size={13} color="#fff" strokeWidth={2} />
        </View>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  container: { paddingHorizontal: 20, paddingVertical: 18, gap: 12 },
  title: { fontSize: 28, fontFamily: fonts.heading, color: '#fff' },
  subtitle: { fontSize: 14, fontFamily: fonts.regular, color: 'rgba(255,255,255,0.66)' },
  overlay: { position: 'absolute', top: 0, left: 0, right: 0 },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 12, gap: 6 },
  card: { borderRadius: 18, paddingVertical: 18, paddingHorizontal: 16 },
  input: { height: 46, minHeight: 46, borderRadius: 12, borderColor: colors.line, backgroundColor: colors.canvas },
  notes: { height: 76, paddingTop: 12, textAlignVertical: 'top' },
  columns: { flexDirection: 'row', gap: 10 },
  hint: { fontSize: 13, lineHeight: 19.5, fontFamily: fonts.regular, color: colors.muted },
  option: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    borderWidth: 1, borderColor: colors.input, borderRadius: 14, padding: 14,
  },
  optionSelected: { borderColor: colors.primary, borderWidth: 1.5, backgroundColor: colors.optionSelected },
  optionTitle: { fontSize: 15, fontFamily: fonts.semibold, color: colors.ink },
  optionDescription: { fontSize: 13, fontFamily: fonts.regular, color: colors.muted },
  radio: {
    height: 22, width: 22, borderRadius: 11, borderWidth: 1, borderColor: colors.ring,
    alignItems: 'center', justifyContent: 'center',
  },
  radioSelected: { borderColor: colors.primary, backgroundColor: colors.primary },
  eye: { flex: 1, gap: 10, borderWidth: 1, borderColor: colors.line, borderRadius: 16, padding: 12 },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  eyeLabel: { flexShrink: 1, fontSize: 13, fontFamily: fonts.semibold, color: colors.ink },
  eyeButtons: { flexDirection: 'row', gap: 6 },
  gallery: {
    width: 40, height: 40, borderWidth: 1, borderColor: colors.input, borderRadius: 11,
    alignItems: 'center', justifyContent: 'center',
  },
  preview: {
    marginHorizontal: 10, aspectRatio: 1, borderRadius: '50%', overflow: 'hidden',
    backgroundColor: colors.sidebar, alignItems: 'center', justifyContent: 'center',
  },
  saved: {
    position: 'absolute', bottom: '12%', right: '12%', width: 20, height: 20, borderRadius: 10,
    backgroundColor: '#166534', alignItems: 'center', justifyContent: 'center',
  },
  consent: {
    flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16,
    borderWidth: 1, borderColor: colors.line, borderRadius: 18, backgroundColor: colors.surface,
  },
  consentText: { flex: 1, fontSize: 14, lineHeight: 20.3, fontFamily: fonts.regular, color: colors.ink },
  toggle: { width: 46, height: 28, borderRadius: 14, backgroundColor: colors.input, padding: 3 },
  knob: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#fff' },
})
