import { useState } from 'react'
import { Text, View } from 'react-native'
import { Button, ErrorText, Field, colors, fonts } from '@/components/ui'
import { PROFILE_LIMITS, validateProfile, type ProfileInput, type ProfileSaveResult } from '@/lib/profile'
import { useProfile } from '@/lib/profile-context'

const fields = [
  { key: 'full_name', label: 'Full name', autoComplete: 'name', textContentType: 'name' },
  { key: 'display_name', label: 'Display name', autoComplete: 'nickname', textContentType: 'nickname' },
  { key: 'job_title', label: 'Job title', autoComplete: 'organization-title', textContentType: 'jobTitle' },
  { key: 'clinic_name', label: 'Clinic name', autoComplete: 'organization', textContentType: 'organizationName' },
  { key: 'phone', label: 'Phone', autoComplete: 'tel', textContentType: 'telephoneNumber' },
] as const

export function ProfileForm({ complete = false, email }: { complete?: boolean; email?: string }) {
  const { profile, save } = useProfile()
  const [input, setInput] = useState<ProfileInput>({
    full_name: profile?.full_name ?? '',
    display_name: profile?.display_name ?? '',
    job_title: profile?.job_title ?? null,
    clinic_name: profile?.clinic_name ?? null,
    phone: profile?.phone ?? null,
  })
  const [result, setResult] = useState<ProfileSaveResult>()
  const [saving, setSaving] = useState(false)
  const errors = result && 'errors' in result ? result.errors : undefined
  const dirty = fields.some(({ key }) => (input[key] ?? '') !== (profile?.[key] ?? ''))

  async function submit() {
    setSaving(true)
    setResult(undefined)
    try {
      const next = await save(input)
      if ('ok' in next) {
        const normalized = validateProfile(input)
        if ('value' in normalized) setInput(normalized.value)
      }
      setResult(next)
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      {fields.filter(({ key }) => !complete || key !== 'phone').map(({ key, label, autoComplete, textContentType }) => (
        <View key={key} style={{ gap: 6 }}>
          <Field
            label={key === 'full_name' && complete ? 'Full name (required)' : label}
            optional={key === 'display_name'}
            value={input[key] ?? ''}
            onChangeText={(value) => {
              setInput({ ...input, [key]: value })
              setResult(undefined)
            }}
            editable={!saving}
            autoComplete={autoComplete}
            textContentType={textContentType}
            keyboardType={key === 'phone' ? 'phone-pad' : undefined}
            maxLength={PROFILE_LIMITS[key]}
          />
          {key === 'display_name' ? (
            <Text style={{ color: colors.muted, fontFamily: fonts.regular }}>
              Shown in the app. Defaults to your first name.
            </Text>
          ) : null}
          {errors?.[key] ? <ErrorText>{errors[key]}</ErrorText> : null}
        </View>
      ))}
      {!complete ? <Field label="Email" value={email ?? ''} editable={false} /> : null}
      {result && 'error' in result ? <ErrorText>{result.error}</ErrorText> : null}
      <Button
        title={complete ? 'Continue' : 'Save changes'}
        onPress={submit}
        loading={saving}
        disabled={!complete && !dirty}
      />
      {result && 'ok' in result && !complete ? (
        <Text accessibilityLiveRegion="polite" style={{ color: colors.secondary, fontFamily: fonts.medium }}>Saved</Text>
      ) : null}
    </>
  )
}
