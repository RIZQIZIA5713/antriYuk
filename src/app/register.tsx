import { useState } from "react";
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

export default function RegisterScreen() {
  const { desktop } = useDesktopLayout();
  const router = useRouter();
  const { registerWithEmail } = useAuth();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [focused, setFocused] = useState<
    "name" | "email" | "phone" | "password" | null
  >(null);

  const notify = (title: string, message: string) => {
    if (Platform.OS === "web") {
      window.alert(`${title}\n\n${message}`);
    } else {
      Alert.alert(title, message);
    }
  };

  const handleRegister = async () => {
    setErrorMsg(null);

    if (
      !fullName.trim() ||
      !email.trim() ||
      !phone.trim() ||
      !password.trim()
    ) {
      const msg =
        "Isi nama lengkap, email, nomor HP, dan password terlebih dahulu.";
      setErrorMsg(msg);
      notify("Lengkapi data", msg);
      return;
    }

    if (password.length < 6) {
      const msg = "Password minimal harus 6 karakter.";
      setErrorMsg(msg);
      notify("Password Terlalu Pendek", msg);
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await registerWithEmail({
        name: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
      });

      if (result.error) {
        setErrorMsg(result.error);
        notify("Gagal Daftar", result.error);
        return;
      }

      if (result.needsEmailConfirmation) {
        notify(
          "Pendaftaran Berhasil",
          "Akun berhasil dibuat di Supabase. Silakan cek email untuk konfirmasi lalu masuk.",
        );
        router.replace("/login");
        return;
      }

      router.replace("/(tabs)/home");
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
            Daftar akun baru untuk mulai antre lebih praktis.
          </Text>

          <Text style={[{ fontSize: 20, fontWeight: "700", color: colors.text }, desktop && desktopStyles.heading]}>
            Buat akun AntriYuk
          </Text>
          <Text style={[commonStyles.subtitle, desktop && { marginTop: 4, marginBottom: 20 }]}>
            Lengkapi data di bawah ini untuk membuat akun Anda.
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
              value={fullName}
              onChangeText={setFullName}
              onFocus={() => setFocused("name")}
              onBlur={() => setFocused(null)}
              placeholder="Nama Lengkap"
              placeholderTextColor={colors.textLight}
              autoCapitalize="words"
              editable={!isSubmitting}
              style={[
                commonStyles.input,
                focused === "name" && { borderColor: colors.primary },
              ]}
            />

            <TextInput
              value={email}
              onChangeText={setEmail}
              onFocus={() => setFocused("email")}
              onBlur={() => setFocused(null)}
              placeholder="Email"
              placeholderTextColor={colors.textLight}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              editable={!isSubmitting}
              style={[
                commonStyles.input,
                focused === "email" && { borderColor: colors.primary },
              ]}
            />

            <TextInput
              value={phone}
              onChangeText={setPhone}
              onFocus={() => setFocused("phone")}
              onBlur={() => setFocused(null)}
              placeholder="Nomor HP"
              placeholderTextColor={colors.textLight}
              keyboardType="phone-pad"
              editable={!isSubmitting}
              style={[
                commonStyles.input,
                focused === "phone" && { borderColor: colors.primary },
              ]}
            />

            <TextInput
              value={password}
              onChangeText={setPassword}
              onFocus={() => setFocused("password")}
              onBlur={() => setFocused(null)}
              placeholder="Password (minimal 6 karakter)"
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
              onPress={handleRegister}
              disabled={isSubmitting}
            >
              <Text style={commonStyles.buttonText}>
                {isSubmitting ? "Mendaftar..." : "Daftar"}
              </Text>
            </Pressable>
          </View>

          <Pressable
            style={{ marginTop: 22, alignItems: "center" }}
            onPress={() => router.replace("/login")}
            disabled={isSubmitting}
          >
            <Text style={commonStyles.cardText}>
              Sudah punya akun?{" "}
              <Text style={{ color: colors.primary, fontWeight: "700" }}>
                Masuk
              </Text>
            </Text>
          </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
