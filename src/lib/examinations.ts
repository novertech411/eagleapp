import { File } from 'expo-file-system'
import { scanStatus } from './report'
import { supabase } from './supabase'
import type { CapturedImage } from './images'
import type { ExaminationStatus, EyeLabel, RiskLevel, ScreeningDisease } from './types'

// Mirrors the web app's createDraftExamination + saveImages + completeExamination
// (eagle-eye/app/(app)/examination/actions.ts and components/examination/examination-form.tsx).
// Row-level security limits every query here to the signed-in user's own records.

export interface NewExamination {
  name: string
  age: string
  phone: string
  symptoms: string
  consent: boolean
  disease: ScreeningDisease
  images: Partial<Record<EyeLabel, CapturedImage>>
}

export function validateExamination(input: NewExamination): string | null {
  const age = Number(input.age)
  if (!input.name.trim()) return 'Enter the patient’s name.'
  if (!input.age.trim() || !Number.isInteger(age) || age < 0 || age > 120) {
    return 'Enter an age between 0 and 120.'
  }
  if (!input.consent) return 'Patient consent is required.'
  if (!input.images.right && !input.images.left) return 'Capture at least one retinal image.'
  return null
}

const SAVE_ERROR = "Couldn't save the examination. Please try again."

// Progress tracks what is already saved, so a retry after a dropped connection
// doesn't create a second patient or upload the same image twice.
export interface SubmitProgress {
  patientId?: string
  examinationId?: string
  savedEyes: EyeLabel[]
}

export async function submitExamination(
  input: NewExamination,
  progress: SubmitProgress,
  onStatus: (status: string) => void,
): Promise<{ error: string } | { examinationId: string }> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Your session has expired. Please sign in again.' }

  if (!progress.patientId) {
    onStatus('Saving patient details…')
    const { data, error } = await supabase
      .from('patients')
      .insert({
        name: input.name.trim(),
        age: Number(input.age),
        phone: input.phone.trim() || null,
        created_by: user.id,
      })
      .select('id')
      .single()
    if (error) {
      console.error('Creating patient failed:', error.message)
      return { error: SAVE_ERROR }
    }
    progress.patientId = data.id as string
  }

  if (!progress.examinationId) {
    const { data, error } = await supabase
      .from('examinations')
      .insert({
        patient_id: progress.patientId,
        symptoms: input.symptoms.trim() || null,
        consent: true,
        disease: input.disease,
        status: 'draft',
        created_by: user.id,
      })
      .select('id')
      .single()
    if (error) {
      console.error('Creating examination failed:', error.message)
      return { error: SAVE_ERROR }
    }
    progress.examinationId = data.id as string
  }
  const examinationId = progress.examinationId

  for (const eye of ['right', 'left'] as const) {
    const image = input.images[eye]
    if (!image || progress.savedEyes.includes(eye)) continue

    onStatus(`Uploading ${eye} eye image…`)
    // The storage policy only allows uploads into a folder named after the user's own examination.
    const path = `${examinationId}/${eye}_${Date.now()}.jpg`
    const bytes = await new File(image.uri).arrayBuffer()
    const { error: uploadError } = await supabase.storage
      .from('retinal-images')
      .upload(path, bytes, { contentType: 'image/jpeg' })
    if (uploadError) {
      console.error('Uploading image failed:', uploadError.message)
      return { error: `Couldn't upload the ${eye} eye image. Check your connection and try again.` }
    }

    const { error } = await supabase.from('retinal_images').insert({
      examination_id: examinationId,
      eye,
      storage_path: path,
      is_from_video: false,
      frame_index: null,
    })
    if (error) {
      console.error('Saving image record failed:', error.message)
      return { error: `Couldn't save the ${eye} eye image. Please try again.` }
    }
    progress.savedEyes.push(eye)
  }

  onStatus('Submitting…')
  const { error } = await supabase
    .from('examinations')
    .update({ status: 'submitted' })
    .eq('id', examinationId)
    .eq('status', 'draft')
  if (error) {
    console.error('Submitting examination failed:', error.message)
    return { error: SAVE_ERROR }
  }

  return { examinationId }
}

export interface ExaminationSummary {
  id: string
  created_at: string | null
  status: ExaminationStatus
  disease: ScreeningDisease
  patientName: string
  patientAge: number
  riskLevel: RiskLevel | null
  eyes: EyeLabel[]
}

interface SummaryRow {
  id: string
  created_at: string | null
  status: ExaminationStatus
  disease: ScreeningDisease
  patients: { name: string; age: number } | null
  retinal_images: { eye: EyeLabel }[] | null
  screening_results: { risk_level: RiskLevel | null } | { risk_level: RiskLevel | null }[] | null
}

const CLINIC_TIME_ZONE = 'Africa/Lagos'
const CLINIC_UTC_OFFSET = '+01:00'

function startOfClinicDay() {
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: CLINIC_TIME_ZONE }).format(new Date())
  return new Date(`${day}T00:00:00${CLINIC_UTC_OFFSET}`).toISOString()
}

export async function getDashboardStats() {
  const count = { count: 'exact', head: true } as const

  const [total, awaiting, completedToday, referrals] = await Promise.all([
    supabase.from('examinations').select('id', count),
    supabase.from('examinations').select('id', count).eq('status', 'submitted'),
    supabase
      .from('screening_results')
      .select('id', count)
      .eq('finalized', true)
      .gte('finalized_at', startOfClinicDay()),
    supabase.from('screening_results').select('id', count).in('risk_level', ['moderate', 'high']),
  ])

  const failed = total.error ?? awaiting.error ?? completedToday.error ?? referrals.error
  if (failed) throw new Error(failed.message)

  return {
    total: total.count ?? 0,
    awaiting: awaiting.count ?? 0,
    completedToday: completedToday.count ?? 0,
    referrals: referrals.count ?? 0,
  }
}

export type ScanFilter = 'referred' | 'analysed' | 'awaiting' | 'results'

export async function listRecentExaminations(
  limit = 50,
  filter?: ScanFilter,
): Promise<ExaminationSummary[]> {
  const { data, error } = await supabase
    .from('examinations')
    .select('id, created_at, status, disease, patients(name, age), retinal_images(eye), screening_results(risk_level)')
    .neq('status', 'draft')
    .order('created_at', { ascending: false })
    .limit(limit)
  if (error) throw new Error(error.message)

  const items = (data as unknown as SummaryRow[]).map((row) => {
    const result = Array.isArray(row.screening_results)
      ? row.screening_results[0]
      : row.screening_results
    return {
      id: row.id,
      created_at: row.created_at,
      status: row.status,
      disease: row.disease,
      patientName: row.patients?.name ?? 'Unknown patient',
      patientAge: row.patients?.age ?? 0,
      riskLevel: result?.risk_level ?? null,
      eyes: [...new Set((row.retinal_images ?? []).map((image) => image.eye))],
    }
  })
  if (!filter) return items
  if (filter === 'results') {
    return items.filter(({ status }) => status === 'analyzed' || status === 'finalized')
  }
  const target = filter === 'analysed' ? 'analyzed' : filter
  return items.filter(({ status, riskLevel }) => scanStatus(status, riskLevel) === target)
}

export interface ExaminationImage {
  eye: EyeLabel
  storagePath: string
  qualityStatus: 'pending' | 'suitable' | 'insufficient'
  createdAt: string | null
}

export interface ExaminationDetail {
  id: string
  status: ExaminationStatus
  disease: ScreeningDisease
  created_at: string | null
  patientName: string
  patientAge: number
  aiResult: unknown
  images: Partial<Record<EyeLabel, ExaminationImage>>
}

export async function getExaminationDetail(id: string): Promise<ExaminationDetail | null> {
  const { data, error } = await supabase
    .from('examinations')
    .select('id, status, disease, created_at, patients(name, age), screening_results(ai_result), retinal_images(eye, storage_path, quality_status, created_at)')
    .eq('id', id)
    .maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) return null

  const row = data as unknown as {
    id: string
    status: ExaminationStatus
    disease: ScreeningDisease
    created_at: string | null
    patients: { name: string; age: number } | null
    screening_results: { ai_result: unknown } | { ai_result: unknown }[] | null
    retinal_images: {
      eye: EyeLabel
      storage_path: string
      quality_status: ExaminationImage['qualityStatus']
      created_at: string | null
    }[] | null
  }
  const result = Array.isArray(row.screening_results)
    ? row.screening_results[0]
    : row.screening_results
  const images: ExaminationDetail['images'] = {}
  const newestFirst = (row.retinal_images ?? [])
    .sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? ''))
  for (const image of newestFirst) {
    images[image.eye] ??= {
      eye: image.eye,
      storagePath: image.storage_path,
      qualityStatus: image.quality_status,
      createdAt: image.created_at,
    }
  }
  return {
    id: row.id,
    status: row.status,
    disease: row.disease,
    created_at: row.created_at,
    patientName: row.patients?.name ?? 'Unknown patient',
    patientAge: row.patients?.age ?? 0,
    aiResult: result?.ai_result ?? null,
    images,
  }
}

export async function getImageUrls(paths: string[]): Promise<Map<string, string>> {
  if (paths.length === 0) return new Map()
  try {
    const { data, error } = await supabase.storage.from('retinal-images').createSignedUrls(paths, 60 * 60)
    if (error) return new Map()

    const urls = new Map<string, string>()
    for (const item of data ?? []) {
      if (!item.error && item.path && item.signedUrl) urls.set(item.path, item.signedUrl)
    }
    return urls
  } catch {
    return new Map()
  }
}
