import { ImageOff, X } from 'lucide-react-native'
import { useState } from 'react'
import { ActivityIndicator, Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Card, EyeChip, Eyebrow, StatusPill, colors, fonts } from '@/components/ui'
import type { ExaminationDetail, ExaminationImage } from '@/lib/examinations'

export const reportEyes = [
  { key: 'right', chip: 'OD', label: 'Right eye' },
  { key: 'left', chip: 'OS', label: 'Left eye' },
] as const

export interface RetinalImageData {
  images: ExaminationDetail['images']
  urls: Map<string, string>
  revision: number
}

const qualityBadges = {
  suitable: { label: 'Good quality', background: '#DCFCE7', color: '#166534' },
  insufficient: { label: 'Poor quality', background: colors.amberBg, color: colors.amberInk },
}

export function RetinalImages({ data, onImageError }: {
  data: RetinalImageData | null | undefined
  onImageError: () => void
}) {
  return (
    <Card style={styles.card}>
      <Eyebrow>Retinal images</Eyebrow>
      <View style={styles.row}>
        {reportEyes.map((eye) => {
          const image = data?.images[eye.key]
          return (
            <EyeTile
              key={eye.key}
              eye={eye}
              image={image}
              uri={image && data?.urls.get(image.storagePath)}
              revision={data?.revision}
              loading={data === undefined}
              missing={Boolean(data && !image)}
              onImageError={onImageError}
            />
          )
        })}
      </View>
    </Card>
  )
}

function EyeTile({ eye, image, uri, revision, loading, missing, onImageError }: {
  eye: (typeof reportEyes)[number]
  image: ExaminationImage | undefined
  uri: string | undefined
  revision: number | undefined
  loading: boolean
  missing: boolean
  onImageError: () => void
}) {
  const [open, setOpen] = useState(false)
  const [loadedRevision, setLoadedRevision] = useState<number>()
  const [failedRevision, setFailedRevision] = useState<number>()
  const available = Boolean(uri && revision !== failedRevision)
  const canOpen = available && loadedRevision === revision
  const quality = image?.qualityStatus
  const badge = quality && quality !== 'pending' ? qualityBadges[quality] : null
  const imageAction = canOpen ? 'open full screen' : missing ? 'not captured' : loading || available ? 'loading' : 'unavailable'

  function handleError() {
    setFailedRevision(revision)
    onImageError()
  }

  return (
    <View style={styles.tile}>
      <Pressable
        accessibilityRole="imagebutton"
        accessibilityLabel={`${eye.label} retinal image, ${imageAction}`}
        disabled={!canOpen}
        onPress={() => setOpen(true)}
        style={styles.tileContent}
      >
        <View style={styles.labelRow}>
          <EyeChip label={eye.chip} included />
          <Text style={styles.eyeLabel}>{eye.label}</Text>
        </View>
        <View style={[styles.square, missing && styles.missing]}>
          {available ? (
            <>
              <Image
                key={revision}
                source={{ uri }}
                resizeMode="contain"
                style={StyleSheet.absoluteFill}
                onLoad={() => setLoadedRevision(revision)}
                onError={handleError}
              />
              {!canOpen ? <ActivityIndicator size="small" color={colors.lavender} /> : null}
            </>
          ) : loading ? (
            <ActivityIndicator size="small" color={colors.lavender} />
          ) : missing ? (
            <Text style={styles.notCaptured}>Not captured</Text>
          ) : (
            <Unavailable />
          )}
        </View>
      </Pressable>
      {badge ? <StatusPill {...badge} /> : null}
      {open ? (
        <ImageViewer label={eye.label} uri={available ? uri : undefined} revision={revision}
          onError={handleError} onClose={() => setOpen(false)} />
      ) : null}
    </View>
  )
}

function Unavailable() {
  return (
    <>
      <ImageOff size={18} color={colors.lavender} />
      <Text style={styles.unavailable}>Image unavailable</Text>
    </>
  )
}

function ImageViewer({ label, uri, revision, onClose, onError }: {
  label: string
  uri: string | undefined
  revision: number | undefined
  onClose: () => void
  onError: () => void
}) {
  const [viewport, setViewport] = useState({ width: 0, height: 0 })

  return (
    <Modal animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <StatusBar style="light" />
      <SafeAreaView style={styles.viewer}>
        <View style={styles.viewerBar}>
          <Text style={styles.viewerLabel}>{label}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Close image" onPress={onClose} style={styles.close}>
            <X size={24} color="#fff" />
          </Pressable>
        </View>
        <ScrollView
          style={styles.viewer}
          onLayout={({ nativeEvent: { layout: { width, height } } }) => setViewport({ width, height })}
          maximumZoomScale={4}
          minimumZoomScale={1}
          centerContent
        >
          {uri ? (
            <Image key={revision} source={{ uri }} resizeMode="contain" style={viewport} onError={onError} accessibilityLabel={label} />
          ) : (
            <View style={[viewport, styles.viewerPlaceholder]}><Unavailable /></View>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  )
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, padding: 16, gap: 10 },
  row: { flexDirection: 'row', gap: 10 },
  tile: { flex: 1, minWidth: 0, gap: 8 },
  tileContent: { gap: 8 },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  eyeLabel: { flexShrink: 1, fontSize: 14, fontFamily: fonts.medium, color: colors.ink },
  square: {
    aspectRatio: 1, borderRadius: 12, overflow: 'hidden', backgroundColor: colors.sidebar,
    alignItems: 'center', justifyContent: 'center', gap: 6,
  },
  missing: { backgroundColor: colors.tint },
  notCaptured: { fontFamily: fonts.regular, fontSize: 13, color: colors.meta, textAlign: 'center' },
  unavailable: { fontFamily: fonts.regular, fontSize: 12, color: 'rgba(255,255,255,0.70)', textAlign: 'center' },
  viewer: { flex: 1, backgroundColor: '#000' },
  viewerBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 },
  viewerLabel: { fontFamily: fonts.semibold, fontSize: 16, color: '#fff' },
  close: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  viewerPlaceholder: { alignItems: 'center', justifyContent: 'center', gap: 6 },
})
