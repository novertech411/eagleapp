import { supabase } from './supabase'
import type { CompletedAnalysis } from './types'

const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/+$/, '')
const REQUEST_TIMEOUT_MS = 120_000

export type AnalyzeResponse =
  | { status: 'complete'; result: CompletedAnalysis }
  | { status: 'processing' }
  | { status: 'error'; message: string }

// Asks the web app to run (or report on) the analysis. The web app downloads the images,
// calls the inference server and saves the result, exactly as it does for the browser.
export async function requestAnalysis(examinationId: string): Promise<AnalyzeResponse> {
  if (!API_URL) return { status: 'error', message: 'EXPO_PUBLIC_API_URL is not set.' }

  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (!token) return { status: 'error', message: 'Your session has expired. Please sign in again.' }

  try {
    const response = await fetch(`${API_URL}/api/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ examinationId }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    })
    const body = (await response.json().catch(() => null)) as Record<string, unknown> | null

    if (response.status === 202) return { status: 'processing' }
    if (response.ok && body?.status === 'complete') {
      return { status: 'complete', result: body.result as CompletedAnalysis }
    }
    const message = typeof body?.error === 'string' ? body.error : `Server returned ${response.status}`
    return { status: 'error', message }
  } catch (error) {
    const message =
      error instanceof Error && error.name === 'TimeoutError'
        ? 'The server took too long to respond.'
        : "Couldn't reach the server. Check your connection."
    return { status: 'error', message }
  }
}
