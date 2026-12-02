import type { ExaminationStatus, EyeLabel, RetinalAnalysis, RiskLevel } from './types'

export function eyeScore(a: RetinalAnalysis): { score: number; threshold: number } | null {
  if (typeof a.risk_score === 'number' && typeof a.threshold === 'number' &&
      Number.isFinite(a.risk_score) && Number.isFinite(a.threshold)) {
    return { score: a.risk_score, threshold: a.threshold }
  }
  for (const finding of a.findings) {
    const match = finding.match(/risk score ([\d.]+)\/100 \(referral threshold ([\d.]+)\)/)
    if (!match) continue
    const score = Number(match[1])
    const threshold = Number(match[2])
    if (Number.isFinite(score) && Number.isFinite(threshold)) return { score, threshold }
  }
  return null
}

export function eyeQualityIssues(a: RetinalAnalysis): { label: string; value: string | null }[] {
  const issues = a.quality_issues ?? a.quality_notes?.split('; ') ?? []
  return issues.filter(Boolean).map((issue) => {
    const score = issue.match(/^(Image too blurry|Low contrast) \(score (\d+), (need >\d+)\)$/i)
    if (score) {
      return {
        label: score[1].toLowerCase().replace(/^image /, ''),
        value: `${score[2]} / ${score[3]}`,
      }
    }
    const brightness = issue.match(/^Image (too dark|too bright) \((brightness [^)]+)\)$/i)
    if (brightness) return { label: brightness[1].toLowerCase(), value: brightness[2] }
    return { label: issue.charAt(0).toLowerCase() + issue.slice(1), value: null }
  })
}

type ScanStatus = 'draft' | 'awaiting' | 'analyzed' | 'completed' | 'referred'

export function scanStatus(status: ExaminationStatus, risk: RiskLevel | null | undefined): ScanStatus {
  if (risk === 'moderate' || risk === 'high') return 'referred'
  if (status === 'finalized') return 'completed'
  if (status === 'analyzed') return 'analyzed'
  return status === 'submitted' ? 'awaiting' : 'draft'
}

export const STATUS_PILLS = {
  draft: { label: 'Draft', background: '#F4F1F8', color: '#4A4358' },
  awaiting: { label: 'Awaiting review', background: '#F4F1F8', color: '#4A4358' },
  analyzed: { label: 'Analysed', background: '#FFF4DC', color: '#8A5A00' },
  completed: { label: 'Completed', background: '#E7F7EE', color: '#14683F' },
  referred: { label: 'Referred', background: '#F1E9FA', color: '#5A1F95' },
} satisfies Record<ScanStatus, { label: string; background: string; color: string }>

export function eyesLabel(eyes: readonly EyeLabel[]) {
  const right = eyes.includes('right')
  const left = eyes.includes('left')
  if (right && left) return 'Both eyes'
  if (right) return 'Right eye'
  return left ? 'Left eye' : null
}
