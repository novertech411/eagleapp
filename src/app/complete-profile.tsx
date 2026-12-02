import { useState } from 'react'
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ProfileForm } from '@/components/ProfileForm'
import { Card, ErrorText, colors, fonts, logo } from '@/components/ui'
import { supabase } from '@/lib/supabase'

export default function CompleteProfileScreen() {
  const [error, setError] = useState<string | null>(null)
  const [signingOut, setSigningOut] = useState(false)

  async function signOut() {
    setSigningOut(true)
    setError(null)
    try {
      const { error } = await supabase.auth.signOut()
      if (error) throw error
    } catch {
      setError('Could not sign out. Please try again.')
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <Image source={logo} style={styles.logo} resizeMode="contain" />
          <Card>
            <Text style={styles.title}>Complete your profile</Text>
            <Text style={styles.subtitle}>Your name appears on screening reports.</Text>
            <ProfileForm complete />
          </Card>
          <Pressable accessibilityRole="button" onPress={signOut} disabled={signingOut} style={styles.signOut}>
            <Text style={styles.link}>{signingOut ? 'Signing out…' : 'Sign out'}</Text>
          </Pressable>
          {error ? <ErrorText>{error}</ErrorText> : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  container: { flexGrow: 1, justifyContent: 'center', padding: 24, gap: 20 },
  logo: { alignSelf: 'center', width: 150, height: 92 },
  title: { fontFamily: fonts.heading, fontSize: 22, color: colors.ink },
  subtitle: { fontFamily: fonts.regular, color: colors.muted },
  signOut: { alignSelf: 'center', padding: 10 },
  link: { fontFamily: fonts.semibold, color: colors.primary, textDecorationLine: 'underline' },
})
