import { useLocalSearchParams } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { AlertTriangle } from 'lucide-react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native'
import { Button, Card, ErrorText, EyeChip, Eyebrow, RiskBadge, colors, fonts } from '@/components/ui'
import { RetinalImages, reportEyes, type RetinalImageData } from '@/components/RetinalImages'
import { GlassTile, HeaderNavigation, VioletHeader } from '@/components/VioletHeader'
import { eyeQualityIssues, eyeScore } from '@/lib/report'
import { requestAnalysis } from '@/lib/api'
import { getExaminationDetail, getImageUrls, type ExaminationDetail } from '@/lib/examinations'
import { diseaseLabel, parseStoredAnalysis, type CompletedAnalysis } from '@/lib/types'

// Same timings as the web app's results panel (components/results/ai-result-panel.tsx).
const POLL_INTERVAL_MS = 3000
const MAX_WAIT_MS = 5 * 60 * 1000

type State =
  | { kind: 'loading' }
  | { kind: 'analyzing' }
  | { kind: 'complete'; result: CompletedAnalysis }
  | { kind: 'error'; message: string }

export default function ResultScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  return <Report key={id} id={id} />
}

function Report({ id }: { id: string }) {
  const [exam, setExam] = useState<ExaminationDetail | null>(null)
  const [state, setState] = useState<State>({ kind: 'loading' })
  const active = useRef(true)
  const [imageData, setImageData] = useState<RetinalImageData | null>()
  const imageRequest = useRef(0)
  const refreshedForCompletion = useRef(false)
  const retriedImage = useRef(false)

  const loadImages = useCallback(async () => {
    const request = ++imageRequest.current
    try {
      const detail = await getExaminationDetail(id)
      if (imageRequest.current !== request) return
      if (!detail) {
        setImageData(null)
        return
      }
      const { images } = detail
      const urls = await getImageUrls(Object.values(images).map((image) => image.storagePath))
      if (imageRequest.current === request) setImageData({ images, urls, revision: request })
    } catch {
      if (imageRequest.current === request) setImageData((current) => current ?? null)
    }
  }, [id])

  const run = useCallback(async () => {
    setState({ kind: 'loading' })
    try {
      const detail = await getExaminationDetail(id)
      if (!active.current) return
      if (!detail) {
        setState({ kind: 'error', message: 'Examination not found.' })
        return
      }
      setExam(detail)

      const stored = parseStoredAnalysis(detail.aiResult)
      // A finalized report can't be re-run; just show what the clinician signed.
      if (stored?.state === 'complete' && (!stored.analysis_failed || detail.status === 'finalized')) {
        setState({ kind: 'complete', result: stored })
        return
      }
      if (detail.status === 'draft') {
        setState({ kind: 'error', message: 'This examination was never submitted.' })
        return
      }

      setState({ kind: 'analyzing' })
      const started = Date.now()
      while (active.current && Date.now() - started < MAX_WAIT_MS) {
        const response = await requestAnalysis(id)
        if (!active.current) return
        if (response.status === 'complete') {
          setState({ kind: 'complete', result: response.result })
          return
        }
        if (response.status === 'error') {
          setState({ kind: 'error', message: response.message })
          return
        }
        await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS))
      }
      if (active.current) {
        setState({
          kind: 'error',
          message: 'This is taking longer than expected. Please retry or assess manually.',
        })
      }
    } catch (e) {
      if (active.current) {
        setState({ kind: 'error', message: e instanceof Error ? e.message : 'Something went wrong.' })
      }
    }
  }, [id])

  useEffect(() => {
    active.current = true
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Start the existing report polling on mount.
    run()
    return () => {
      active.current = false
    }
  }, [run])

  useEffect(() => {
    let mounted = true
    void Promise.resolve().then(() => { if (mounted) return loadImages() })
    return () => {
      mounted = false
      imageRequest.current += 1
    }
  }, [loadImages])

  const complete = state.kind === 'complete'
  useEffect(() => {
    if (!complete) {
      refreshedForCompletion.current = false
      return
    }
    if (refreshedForCompletion.current) return
    refreshedForCompletion.current = true
    void Promise.resolve().then(loadImages)
  }, [complete, loadImages])

  function retryImage() {
    if (retriedImage.current) return
    retriedImage.current = true
    void loadImages()
  }

  const { bottom } = useSafeAreaInsets()
  const result = state.kind === 'complete' ? state.result : null
  const confidence = result?.confidence
  const disease = exam ? diseaseLabel(exam.disease) : ''

  return (
    <ScrollView style={{ backgroundColor: colors.canvas }}>
      <StatusBar style="light" />
      <VioletHeader variant="expanded">
        <HeaderNavigation title="Report" />
        {exam ? (
          <View style={styles.patientBlock}>
            <Text style={styles.patient}>{exam.patientName}, {exam.patientAge}</Text>
            <Text style={styles.subtitle}>Screening for {disease}</Text>
          </View>
        ) : null}
        {result ? (
          <GlassTile style={styles.glassRow}>
            <RiskBadge risk={result.risk_level} />
            {confidence == null ? <Text style={styles.confidence}>Confidence unavailable</Text> : (
              <>
                <View style={styles.confidenceTrack}>
                  <View style={[styles.confidenceFill, { width: percent(confidence * 100) }]} />
                </View>
                <Text style={styles.confidence}>{Math.round(confidence * 100)}% confidence</Text>
              </>
            )}
          </GlassTile>
        ) : state.kind !== 'error' ? (
          <GlassTile style={styles.glassRow}>
            <ActivityIndicator size="small" color="#fff" />
            <Text style={styles.confidence}>Analysing retinal images…</Text>
          </GlassTile>
        ) : null}
      </VioletHeader>
      <View style={[styles.container, { paddingBottom: bottom + 18 }]}>
        {state.kind === 'error' ? (
          <Card style={styles.card}>
            <ErrorText>{state.message}</ErrorText>
            <Button title="Retry" onPress={run} />
          </Card>
        ) : null}
        {result?.recommendation ? (
          <Card style={[styles.card, { gap: 8 }]}>
            <Eyebrow>Recommendation</Eyebrow>
            <Text style={styles.body}>{result.recommendation}</Text>
          </Card>
        ) : null}
        <RetinalImages data={imageData} onImageError={retryImage} />
        {result ? <ResultDetails result={result} disease={disease} onRetry={run} /> : null}
        <Text style={styles.disclaimer}>
          AI screening supports, and does not replace, clinical judgement. Review and sign off this
          report on the Eagle Eye web app.
        </Text>
      </View>
    </ScrollView>
  )
}

function percent(value: number): `${number}%` {
  return `${Math.min(100, Math.max(0, value))}%`
}

function ResultDetails({ result, disease, onRetry }: {
  result: CompletedAnalysis
  disease: string
  onRetry: () => void
}) {
  const available = reportEyes.flatMap((eye) => {
    const analysis = result.eyes?.[eye.key]
    return analysis ? [{ ...eye, analysis, score: eyeScore(analysis) }] : []
  })
  const insufficient = available.filter(({ analysis }) => analysis.image_quality === 'insufficient')
  const thresholds = available.flatMap(({ chip, score }) =>
    score ? [{ chip, value: score.threshold.toFixed(1) }] : [],
  )
  const sharedThreshold = thresholds.every(({ value }) => value === thresholds[0]?.value)

  return (
    <>
      {available.length || result.findings.length ? (
        <Card style={[styles.card, { gap: 14 }]}>
          <Eyebrow>Findings · {disease} risk score</Eyebrow>
          {available.length ? available.map(({ key, chip, label, score }) => (
            <View key={key} style={styles.eye}>
              <View style={styles.row}>
                <EyeChip label={chip} included />
                <Text style={styles.eyeLabel}>{label}</Text>
                {score ? (
                  <Text style={styles.score}>
                    {score.score.toFixed(1)}<Text style={styles.outOf}> /100</Text>
                  </Text>
                ) : null}
              </View>
              {score ? (
                <View style={styles.track}
                  accessible accessibilityLabel={`${label}: ${score.score.toFixed(1)} out of 100. Referral threshold ${score.threshold.toFixed(1)}`}>
                  <View style={[styles.fill, {
                    width: percent(score.score),
                    backgroundColor: score.score >= score.threshold ? colors.highRiskBar : '#16A34A',
                  }]} />
                  <View style={[styles.tick, { left: percent(score.threshold) }]} />
                </View>
              ) : <Text style={styles.legend}>Score unavailable</Text>}
            </View>
          )) : result.findings.map((finding, index) => (
            <Text key={index} style={styles.body}>• {finding}</Text>
          ))}
          {thresholds.length ? (
            <View style={styles.row}>
              <View style={styles.legendTick} />
              <Text style={styles.legend}>
                {sharedThreshold
                  ? `Referral threshold ${thresholds[0].value}`
                  : `Referral thresholds ${thresholds.map(({ chip, value }) => `${chip} ${value}`).join(' · ')}`}
              </Text>
            </View>
          ) : null}
        </Card>
      ) : null}
      {insufficient.length ? (
        <Card style={[styles.card, styles.warning]}>
          <View style={styles.row}>
            <AlertTriangle size={15} strokeWidth={1.8} color={colors.amberInk} />
            <Eyebrow color={colors.amberInk}>Image quality: insufficient</Eyebrow>
          </View>
          {insufficient.flatMap(({ key, label, analysis }) =>
            eyeQualityIssues(analysis).map((issue, index) => (
              <View key={`${key}-${index}`} style={styles.row}>
                <Text style={styles.issue}>{label}: {issue.label}</Text>
                {issue.value ? <Text style={styles.issueValue}>{issue.value}</Text> : null}
              </View>
            )),
          )}
        </Card>
      ) : null}
      {result.analysis_failed ? (
        <>
          <ErrorText>Analysis could not be completed for at least one image.</ErrorText>
          <Button title="Retry analysis" onPress={onRetry} />
        </>
      ) : null}
    </>
  )
}

const styles = StyleSheet.create({
  container: { paddingVertical: 18, paddingHorizontal: 20, gap: 12 },
  card: { borderRadius: 16, padding: 16, gap: 10 },
  patientBlock: { gap: 4, paddingTop: 4 },
  patient: { fontSize: 28, lineHeight: 32, letterSpacing: -0.56, fontFamily: fonts.heading, color: '#fff', textTransform: 'capitalize' },
  subtitle: { fontSize: 14, fontFamily: fonts.regular, color: 'rgba(255,255,255,0.66)' },
  glassRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 14, gap: 12 },
  confidence: { flexShrink: 1, fontSize: 12, fontFamily: fonts.medium, color: 'rgba(255,255,255,0.80)' },
  confidenceTrack: { flex: 1, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.12)' },
  confidenceFill: { height: 6, borderRadius: 3, backgroundColor: colors.lavender },
  body: { fontSize: 15, fontFamily: fonts.medium, color: colors.ink, lineHeight: 22 },
  eye: { gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  eyeLabel: { flex: 1, fontSize: 14, fontFamily: fonts.medium, color: colors.ink },
  score: { fontSize: 16, fontFamily: fonts.heading, color: colors.ink },
  outOf: { fontSize: 12, fontFamily: fonts.regular, color: colors.meta },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.divider },
  fill: { height: 8, borderRadius: 4 },
  tick: { position: 'absolute', top: -4, width: 2, height: 16, borderRadius: 1,
    transform: [{ translateX: -1 }], backgroundColor: colors.sidebar },
  legendTick: { width: 2, height: 12, borderRadius: 1, backgroundColor: colors.sidebar },
  legend: { flexShrink: 1, fontSize: 12, fontFamily: fonts.regular, color: colors.muted },
  warning: { backgroundColor: colors.amberBg, borderColor: colors.warningBorder },
  issue: { flex: 1, fontSize: 14, fontFamily: fonts.regular, color: colors.warningInk },
  issueValue: { fontSize: 13, fontFamily: fonts.medium, color: colors.amberInk },
  disclaimer: { fontSize: 12, lineHeight: 18, fontFamily: fonts.regular, color: colors.tableMeta, textAlign: 'center' },
})
