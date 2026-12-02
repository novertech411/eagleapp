// Copied from the web app (eagle-eye/lib/supabase/types.ts and lib/ai-result.ts).
// Keep these in sync when the database schema or the stored analysis shape changes.

export type ExaminationStatus = 'draft' | 'submitted' | 'analyzed' | 'finalized'
export type EyeLabel = 'right' | 'left'
export type RiskLevel = 'low' | 'moderate' | 'high' | 'inconclusive'
export type ScreeningDisease = 'glaucoma' | 'diabetic_retinopathy'
export type ImageQuality = 'suitable' | 'insufficient'

export interface RetinalAnalysis {
  risk_score?: number
  threshold?: number
  quality_issues?: string[]
  risk_level: RiskLevel
  confidence: number | null
  cdr_estimate: string | null
  findings: string[]
  recommendation: string | null
  image_quality: ImageQuality | null
  quality_notes: string | null
  analysis_failed: boolean
}

export interface CompletedAnalysis extends RetinalAnalysis {
  state: 'complete'
  eyes: Partial<Record<EyeLabel, RetinalAnalysis>>
  model: string
  analyzed_at: string
}

export interface ProcessingAnalysis {
  state: 'processing'
  started_at: string
}

export type StoredAnalysis = ProcessingAnalysis | CompletedAnalysis

export function parseStoredAnalysis(value: unknown): StoredAnalysis | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const state = (value as { state?: unknown }).state
  return state === 'processing' || state === 'complete' ? (value as StoredAnalysis) : null
}

export const DISEASES: readonly { value: ScreeningDisease; label: string; description: string }[] = [
  { value: 'glaucoma', label: 'Glaucoma', description: 'Optic disc and cup changes' },
  {
    value: 'diabetic_retinopathy',
    label: 'Diabetic retinopathy',
    description: 'Referable (moderate or worse) DR',
  },
]

export function diseaseLabel(disease: ScreeningDisease) {
  return DISEASES.find((d) => d.value === disease)?.label ?? disease
}

export const RISK_STYLES: Record<
  RiskLevel,
  { label: string; color: string; background: string; dot: string }
> = {
  low: { label: 'Low risk', color: '#166534', background: '#DCFCE7', dot: '#16A34A' },
  moderate: { label: 'Moderate risk', color: '#8A5A00', background: '#FFF4DC', dot: '#E6A100' },
  high: { label: 'High risk', color: '#991B1B', background: '#FEE2E2', dot: '#DC2626' },
  inconclusive: { label: 'Inconclusive', color: '#4A4358', background: '#F4F1F8', dot: '#9A93A8' },
}
