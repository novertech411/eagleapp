import { useState } from 'react'
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Button, Card, ErrorText, Field, colors, fonts, logo } from '@/components/ui'
import { errorMessage, NETWORK_ERROR } from '@/lib/auth-errors'
import { PROFILE_LIMITS, validateProfile } from '@/lib/profile'
import { supabase } from '@/lib/supabase'

// The root layout routes the user once their session and profile are ready.
export default function LoginScreen() {
  const [signUp, setSignUp] = useState(false)
  const [fullName, setFullName] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [notice, setNotice] = useState<string | null>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  function switchMode(next: boolean) {
    setSignUp(next)
    setPassword('')
    setConfirmPassword('')
    setError(null)
    setNotice(null)
  }

  async function submit() {
    if (loading || !email.trim() || !password) return
    setError(null)
    setNotice(null)
    setLoading(true)
    try {
      const credentials = { email: email.trim(), password }
      if (!signUp) {
        const { error } = await supabase.auth.signInWithPassword(credentials)
        if (error) setError(errorMessage(error))
        return
      }

      const result = validateProfile({
        full_name: fullName,
        display_name: displayName,
        job_title: null,
        clinic_name: null,
        phone: null,
      })
      if ('errors' in result) {
        setError(Object.values(result.errors).join(' '))
        return
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.')
        return
      }
      const { full_name, display_name } = result.value
      const { data, error } = await supabase.auth.signUp({
        ...credentials,
        options: { data: { full_name, display_name } },
      })
      if (error) {
        setError(errorMessage(error))
      } else if (!data.session) {
        switchMode(false)
        setNotice('Check your email to confirm your account, then sign in here.')
      }
    } catch {
      setError(NETWORK_ERROR)
    } finally {
      setLoading(false)
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={styles.hero}>
            <Image source={logo} style={styles.logo} resizeMode="contain" />
            <Text style={styles.brand}>EAGLE LENSE</Text>
            <Text style={styles.tagline}>See the signs before sight is lost.</Text>
          </View>

          <Card>
            <Text style={styles.title}>{signUp ? 'Create account' : 'Welcome to Eagle Lense'}</Text>
            {signUp ? (
              <>
                <Field label="Full name" value={fullName} onChangeText={setFullName}
                  autoComplete="name" textContentType="name" maxLength={PROFILE_LIMITS.full_name} />
                <Field label="Display name" optional value={displayName} onChangeText={setDisplayName}
                  autoComplete="nickname" textContentType="nickname" maxLength={PROFILE_LIMITS.display_name} />
                <Text style={styles.hint}>Shown in the app. Defaults to your first name.</Text>
              </>
            ) : null}
            <Field
              label="Email"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              textContentType="emailAddress"
              placeholder="you@clinic.org"
            />
            <Field
              label="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete={signUp ? 'new-password' : 'current-password'}
              textContentType={signUp ? 'newPassword' : 'password'}
              onSubmitEditing={signUp ? undefined : submit}
            />
            {signUp ? (
              <Field label="Confirm password" value={confirmPassword} onChangeText={setConfirmPassword}
                secureTextEntry autoComplete="new-password" textContentType="newPassword" onSubmitEditing={submit} />
            ) : null}
            {error ? <ErrorText>{error}</ErrorText> : null}
            {notice ? <Text accessibilityLiveRegion="polite" style={styles.hint}>{notice}</Text> : null}
            <Button
              title={signUp ? 'Create account' : 'Sign in'}
              onPress={submit}
              loading={loading}
              disabled={!email.trim() || !password || (signUp && (!fullName.trim() || !confirmPassword))}
            />
            <Pressable accessibilityRole="button" disabled={loading} onPress={() => switchMode(!signUp)}>
              <Text style={styles.switchMode}>
                {signUp ? 'Already have an account? Sign in' : "Don't have an account? Create one"}
              </Text>
            </Pressable>
          </Card>

          <Text style={styles.footer}>by Eagle Eye Tech Ltd</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  container: { flexGrow: 1, justifyContent: 'center', padding: 24, gap: 28 },
  hero: { alignItems: 'center', gap: 6 },
  logo: { width: 150, height: 92 },
  brand: { fontFamily: fonts.heading, fontSize: 22, letterSpacing: 1.4, color: colors.primary },
  tagline: { fontFamily: fonts.regular, fontSize: 15, color: colors.muted, textAlign: 'center' },
  title: { fontFamily: fonts.heading, fontSize: 22, color: colors.ink, letterSpacing: -0.4 },
  hint: { fontFamily: fonts.regular, color: colors.muted },
  switchMode: { fontFamily: fonts.semibold, color: colors.primary, textAlign: 'center', paddingVertical: 8 },
  footer: { fontFamily: fonts.regular, fontSize: 12, color: colors.meta, textAlign: 'center' },
})
