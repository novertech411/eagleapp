import Constants from 'expo-constants'
import { StatusBar } from 'expo-status-bar'
import { useState } from 'react'
import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { ProfileForm } from '@/components/ProfileForm'
import { TabHeader } from '@/components/ScanList'
import { Button, Card, ErrorText, Heading, colors, fonts } from '@/components/ui'
import { displayNameFor } from '@/lib/profile'
import { useProfile } from '@/lib/profile-context'
import { useSession } from '@/lib/session'
import { supabase } from '@/lib/supabase'

export default function ProfileScreen() {
  const { session } = useSession()
  const { profile } = useProfile()
  const name = displayNameFor(profile, session?.user.email)
  const initials = name.split(/\s+/).slice(0, 2).map((word) => [...word][0]).join('').toUpperCase()
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function signOut() {
    setBusy(true)
    setError(null)
    try {
      const result = await supabase.auth.signOut()
      if (result.error) setError(result.error.message)
    } catch {
      setError('Could not sign out. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <ScrollView style={{ backgroundColor: colors.canvas }} keyboardShouldPersistTaps="handled">
      <StatusBar style="light" />
      <TabHeader title="Profile" />
      <View style={styles.body}>
        <View style={styles.identity}>
          <View style={styles.avatar}><Text style={styles.initials}>{initials}</Text></View>
          <View style={{ flex: 1 }}>
            <Heading>{name}</Heading>
            {profile?.job_title ? <Text style={styles.detail}>{profile.job_title}</Text> : null}
          </View>
        </View>
        <Card>
          <ProfileForm email={session?.user.email} />
        </Card>
        <Text style={styles.detail}>Version {Constants.expoConfig?.version ?? 'unavailable'}</Text>
        {error ? <ErrorText>{error}</ErrorText> : null}
        <Button title="Sign out" variant="secondary" onPress={signOut} loading={busy} />
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  body: { padding: 20, paddingBottom: 38, gap: 12 },
  identity: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 44, height: 44, borderRadius: 22, alignItems: 'center',
    justifyContent: 'center', backgroundColor: colors.purpleTint,
  },
  initials: { fontFamily: fonts.semibold, fontSize: 14, color: colors.primary },
  detail: { fontFamily: fonts.regular, fontSize: 14, color: colors.secondary },
})
