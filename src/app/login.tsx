import { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { colors, commonStyles, desktopStyles } from "../styles/theme";
import { useDesktopLayout } from "../hooks/useDesktopLayout";
import { useAuth } from "../context/AuthContext";
import { GoogleIcon } from "../components/GoogleIcon";

export default function LoginScreen() {
  const { desktop } = useDesktopLayout();
  const router = useRouter();
  const { isLoggedIn, loginWithEmail, loginWithGoogle } = useAuth();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [focused, setFocused] = useState<"identifier" | "password" | null>(
    null,
  );

  useEffect(() => {
    if (isLoggedIn) {
      router.replace("/(tabs)/home");
    }
  }, [isLoggedIn, router]);

  const notify = (title: string, message: string) => {
    if (Platform.OS === "web") {
      window.alert(`${title}\n\n${message}`);
    } else {
      Alert.alert(title, message);
    }
  };

  const handleLogin = async () => {
    setErrorMsg(null);
    const trimmed = identifier.trim();
    if (!trimmed || !password.trim()) {
      const msg = "Masukkan email dan password.";
      setErrorMsg(msg);
      notify("Lengkapi data", msg);
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      const msg = "Masukkan alamat email yang valid.";
      setErrorMsg(msg);
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await loginWithEmail(trimmed, password);
      if (result.error) {
        setErrorMsg(result.error);
        notify("Gagal Masuk", result.error);
        return;
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Gagal masuk. Coba lagi.";
      setErrorMsg(msg);
      notify("Gagal Masuk", msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      const result = await loginWithGoogle();
      if (result.error) {
        setErrorMsg(result.error);
        notify("Gagal Masuk dengan Google", result.error);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={commonStyles.screen} edges={["top"]}>
      <StatusBar barStyle="dark-content" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "web" ? undefined : "padding"}
      >
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={[
            commonStyles.container,
            desktop && desktopStyles.authContent,
            {
              flexGrow: 1,
              justifyContent: focused && !desktop ? "flex-start" : "center",
              paddingBottom: desktop ? 40 : 24,
            },
          ]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <View style={desktop && desktopStyles.authCard}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 11,
                backgroundColor: colors.primary,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text
                style={{ color: "#FFFFFF", fontSize: 19, fontWeight: "800" }}
              >
                A
              </Text>
            </View>
            <Text
              style={{
                color: colors.primary,
                fontSize: 26,
                fontWeight: "800",
                letterSpacing: -0.4,
              }}
            >
              AntriYuk
            </Text>
          </View>
          <Text
            style={[commonStyles.cardText, { marginTop: 6, marginBottom: 24 }]}
          >
            Antrean lebih mudah, waktu lebih berarti.
          </Text>

          <Text style={[{ fontSize: 20, fontWeight: "700", color: colors.text }, desktop && desktopStyles.heading]}>
            Masuk ke akun Anda
          </Text>
          <Text style={[commonStyles.subtitle, desktop && { marginTop: 4, marginBottom: 20 }]}>
            Nikmati kemudahan mengambil antrean dan mengelola layanan.
          </Text>

          {errorMsg ? (
            <View
              style={{
                backgroundColor: "#FEF2F2",
                borderWidth: 1,
                borderColor: "#FECACA",
                borderRadius: 10,
                padding: 12,
                marginBottom: 12,
              }}
            >
              <Text style={{ color: "#B91C1C", fontSize: 13 }}>{errorMsg}</Text>
            </View>
          ) : null}

          <View style={{ gap: 12 }}>
            <TextInput
              value={identifier}
              onChangeText={setIdentifier}
              onFocus={() => setFocused("identifier")}
              onBlur={() => setFocused(null)}
              placeholder="Email"
              placeholderTextColor={colors.textLight}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              editable={!isSubmitting}
              style={[
                commonStyles.input,
                focused === "identifier" && { borderColor: colors.primary },
              ]}
            />

            <TextInput
              value={password}
              onChangeText={setPassword}
              onFocus={() => setFocused("password")}
              onBlur={() => setFocused(null)}
              placeholder="Password"
              placeholderTextColor={colors.textLight}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              editable={!isSubmitting}
              style={[
                commonStyles.input,
                focused === "password" && { borderColor: colors.primary },
              ]}
            />

            <Pressable
              style={[commonStyles.button, isSubmitting && { opacity: 0.7 }]}
              onPress={handleLogin}
              disabled={isSubmitting}
            >
              <Text style={commonStyles.buttonText}>
                {isSubmitting ? "Memproses..." : "Masuk"}
              </Text>
            </Pressable>
          </View>

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              marginVertical: 18,
            }}
          >
            <View
              style={{ flex: 1, height: 1, backgroundColor: colors.border }}
            />
            <Text
              style={{
                marginHorizontal: 12,
                color: colors.textLight,
                fontSize: 12,
              }}
            >
              atau
            </Text>
            <View
              style={{ flex: 1, height: 1, backgroundColor: colors.border }}
            />
          </View>

          <Pressable
            style={[
              commonStyles.secondaryButton,
              {
                marginTop: 0,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 10,
                opacity: isSubmitting ? 0.7 : 1,
              },
            ]}
            onPress={handleGoogleLogin}
            disabled={isSubmitting}
          >
            <GoogleIcon size={19} />
            <Text style={commonStyles.secondaryButtonText}>
              {isSubmitting ? "Menghubungkan..." : "Masuk dengan Google"}
            </Text>
          </Pressable>

          <Pressable
            style={{ marginTop: 22, alignItems: "center" }}
            onPress={() => router.push("/register")}
            disabled={isSubmitting}
          >
            <Text style={commonStyles.cardText}>
              Belum punya akun?{" "}
              <Text style={{ color: colors.primary, fontWeight: "700" }}>
                Daftar
              </Text>
            </Text>
          </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
