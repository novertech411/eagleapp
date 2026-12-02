// Keep in sync with eagle-eye/lib/profile.ts.

export interface Profile {
  id: string
  full_name: string
  display_name: string
  job_title: string | null
  clinic_name: string | null
  phone: string | null
}

export type ProfileInput = Omit<Profile, 'id'>
export type ProfileErrors = Partial<Record<keyof ProfileInput, string>>
export type ProfileSaveResult = { errors: ProfileErrors } | { error: string } | { ok: true }

export const PROFILE_LIMITS = { full_name: 100, display_name: 40, job_title: 60, clinic_name: 100, phone: 30 } as const

export function isProfileComplete(p: Profile | null): boolean {
  return Boolean(p?.full_name.trim())
}

export function displayNameFor(p: Profile | null, email: string | null | undefined): string {
  return p?.display_name.trim() || p?.full_name.trim().split(/\s+/)[0] || email?.split('@')[0] || ''
}

export function clinicNameFor(p: Profile | null): string {
  return p?.clinic_name?.trim() || 'Main clinic'
}

export function validateProfile(input: ProfileInput): { value: ProfileInput } | { errors: ProfileErrors } {
  const trim = (value: unknown) => typeof value === 'string' ? value.trim() : ''
  const value: ProfileInput = {
    full_name: trim(input.full_name),
    display_name: trim(input.display_name),
    job_title: trim(input.job_title) || null,
    clinic_name: trim(input.clinic_name) || null,
    phone: trim(input.phone) || null,
  }
  const errors: ProfileErrors = {}
  if ([...value.full_name].length < 2) errors.full_name = 'Enter at least 2 characters for your full name.'

  for (const field of Object.keys(PROFILE_LIMITS) as (keyof ProfileInput)[]) {
    const limit = PROFILE_LIMITS[field]
    if ([...(value[field] ?? '')].length > limit) errors[field] = `Enter no more than ${limit} characters.`
  }
  return Object.keys(errors).length ? { errors } : { value }
}
