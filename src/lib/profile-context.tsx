import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { validateProfile, type Profile, type ProfileInput, type ProfileSaveResult } from './profile'
import { useSession } from './session'
import { supabase } from './supabase'

interface ProfileState {
  profile: Profile | null
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
  save: (input: ProfileInput) => Promise<ProfileSaveResult>
}

const ProfileContext = createContext<ProfileState | null>(null)
const columns = 'id, full_name, display_name, job_title, clinic_name, phone'

export function ProfileProvider({ children }: { children: ReactNode }) {
  const { session } = useSession()
  const userId = session?.user.id
  // Scope both the profile and any in-flight requests to the current account.
  return <AccountProfile key={userId} userId={userId}>{children}</AccountProfile>
}

function AccountProfile({ userId, children }: { userId?: string; children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(Boolean(userId))
  const [error, setError] = useState<string | null>(null)
  const loadRequest = useRef(0)

  const load = useCallback(async () => {
    if (!userId) return
    const request = ++loadRequest.current
    try {
      const { data, error } = await supabase.from('profiles')
        .select(columns).eq('id', userId).maybeSingle<Profile>()
      if (error) throw error
      if (request !== loadRequest.current) return
      setProfile(data)
      setError(null)
    } catch {
      if (request === loadRequest.current) {
        setError('Could not load your profile. Check your connection and try again.')
      }
    } finally {
      if (request === loadRequest.current) setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    let active = true
    void Promise.resolve().then(() => { if (active) return load() })
    return () => {
      active = false
      loadRequest.current += 1
    }
  }, [load])

  async function refresh() {
    if (!userId) return
    setLoading(true)
    await load()
  }

  async function save(input: ProfileInput): Promise<ProfileSaveResult> {
    if (!userId) return { error: 'Sign in to update your profile.' }

    const result = validateProfile(input)
    if ('errors' in result) return result

    try {
      const { data, error } = await supabase.from('profiles')
        .upsert({ id: userId, ...result.value })
        .select(columns).single<Profile>()
      if (error) throw error
      loadRequest.current += 1
      setProfile(data)
      setError(null)
      setLoading(false)
      return { ok: true }
    } catch {
      return { error: 'Could not save your profile. Please try again.' }
    }
  }

  return <ProfileContext.Provider value={{ profile, loading, error, refresh, save }}>{children}</ProfileContext.Provider>
}

export function useProfile() {
  const state = useContext(ProfileContext)
  if (!state) throw new Error('useProfile must be used within ProfileProvider')
  return state
}
