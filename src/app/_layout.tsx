import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter'
import { Poppins_600SemiBold } from '@expo-google-fonts/poppins'
import { useFonts } from 'expo-font'
import { Stack } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ActivityIndicator, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Button, ErrorText, Heading, LegacyButtonStyleContext, colors, fonts } from '@/components/ui'
import { isProfileComplete } from '@/lib/profile'
import { ProfileProvider, useProfile } from '@/lib/profile-context'
import { SessionProvider, useSession } from '@/lib/session'

SplashScreen.preventAutoHideAsync()

function RootStack({ splashHidden, hideSplash }: { splashHidden: boolean; hideSplash: () => void }) {
  const { session, loading } = useSession()
  const { profile, loading: profileLoading, error, refresh } = useProfile()
  const signedIn = session !== null
  const [fontsLoaded, fontError] = useFonts({
    Poppins_600SemiBold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
  })
  // Fall back to system fonts rather than staying on the splash screen if fonts fail to load.
  const ready = !loading && (fontsLoaded || fontError !== null) && (!signedIn || !profileLoading || Boolean(error))

  useEffect(() => {
    if (ready) hideSplash()
  }, [ready, hideSplash])

  if (!ready) {
    return splashHidden ? (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.canvas }}>
        <ActivityIndicator color={colors.primary} accessibilityLabel="Loading profile" />
      </View>
    ) : null
  }

  if (signedIn && error) {
    return (
      <SafeAreaView style={{ flex: 1, justifyContent: 'center', backgroundColor: colors.canvas, padding: 24 }}>
        <View style={{ gap: 16 }}>
          <Heading>Profile unavailable</Heading>
          <ErrorText>{error}</ErrorText>
          <Button title="Retry" onPress={refresh} loading={profileLoading} />
        </View>
      </SafeAreaView>
    )
  }

  const complete = isProfileComplete(profile)
  return (
    <LegacyButtonStyleContext.Provider value={!signedIn}>
      <Stack
        screenOptions={{
          headerTintColor: colors.primary,
          headerTitleStyle: { fontFamily: fonts.heading, color: colors.ink },
          headerStyle: { backgroundColor: colors.canvas },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.canvas },
        }}
      >
        <Stack.Protected guard={signedIn && complete}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="new" options={{ headerShown: false }} />
          <Stack.Screen name="results/[id]" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={signedIn && !complete}>
          <Stack.Screen name="complete-profile" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="login" options={{ headerShown: false }} />
        </Stack.Protected>
      </Stack>
    </LegacyButtonStyleContext.Provider>
  )
}

export default function RootLayout() {
  // The account provider remounts the stack when the signed-in user changes.
  const splashWasHidden = useRef(false)
  const [splashHidden, setSplashHidden] = useState(false)
  const hideSplash = useCallback(() => {
    if (splashWasHidden.current) return
    void SplashScreen.hideAsync().then(() => {
      splashWasHidden.current = true
      setSplashHidden(true)
    })
  }, [])

  return (
    <SessionProvider>
      <ProfileProvider>
        <StatusBar style="dark" />
        <RootStack splashHidden={splashHidden} hideSplash={hideSplash} />
      </ProfileProvider>
    </SessionProvider>
  )
}
