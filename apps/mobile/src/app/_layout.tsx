import { useEffect } from "react";
import { Stack } from "expo-router";
import { ConvexReactClient, useConvexAuth } from "convex/react";
import { ConvexAuthProvider } from "@convex-dev/auth/react";
import * as SecureStore from "expo-secure-store";
import { ActivityIndicator, Text, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthScreen } from "@/features/account/components/AuthScreen";
import { OfflineBanner, useOnline } from "@/features/account/components/OfflineBanner";
import { useHomeWidgets } from "@/hooks/useHomeWidgets";
import { isWeb } from "@/services/platform";
import { allowPlayback } from "@/services/audio";
import { colors } from "@/theme/colors";

const convex = new ConvexReactClient(process.env.EXPO_PUBLIC_CONVEX_URL!, { unsavedChangesWarning: false });
const secureStorage = {
  getItem: SecureStore.getItemAsync,
  setItem: SecureStore.setItemAsync,
  removeItem: SecureStore.deleteItemAsync,
};

/** Keeps the Android home-screen widgets up to date while the app is open (renders nothing). */
function HomeWidgetSync() {
  useHomeWidgets();
  return null;
}

function Gate() {
  const { isLoading, isAuthenticated } = useConvexAuth();
  // Sound must work for everyone who opens a board (also on silent), not only for the person who recorded it.
  useEffect(() => void allowPlayback(), []);
  const online = useOnline();
  // The saved session token is read from device storage; with no token we show log in / sign up.
  if (isLoading)
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 12 }}>
        <ActivityIndicator color={colors.accent} />
        {!online && <Text style={{ color: colors.muted }}>Waiting for a connection…</Text>}
      </View>
    );
  if (!isAuthenticated) return <AuthScreen />;
  return (
    <>
      <HomeWidgetSync />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.ink } }} />
    </>
  );
}

export default function Root() {
  return (
    <SafeAreaProvider>
      <ConvexAuthProvider client={convex} storage={isWeb ? undefined : secureStorage}>
        <View style={{ flex: 1, backgroundColor: colors.ink }}>
          <OfflineBanner />
          <Gate />
        </View>
      </ConvexAuthProvider>
    </SafeAreaProvider>
  );
}
