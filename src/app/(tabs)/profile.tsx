import { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Modal,
  TextInput,
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { colors, commonStyles, desktopStyles } from "../../styles/theme";
import { useDesktopLayout } from "../../hooks/useDesktopLayout";
import { useAuth } from "../../context/AuthContext";

type InfoModalKey = "info" | "edit" | "faq" | "privacy" | "terms" | null;

const AVATAR_PRESETS = [
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200",
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200",
];

export default function ProfileScreen() {
  const { desktop } = useDesktopLayout();
  const router = useRouter();
  const auth = useAuth();

  const initialName = auth.userName || "Pengguna AntriYuk";
  const initialEmail = auth.userEmail || "";
  const initialPhone = auth.userPhone || "";
  const initialAvatar = auth.avatarUri || "";

  const profileName = initialName;
  const profileEmail = initialEmail;
  const profilePhone = initialPhone;
  const profileAvatar = initialAvatar;

  const [draftName, setDraftName] = useState(initialName);
  const [draftPhone, setDraftPhone] = useState(initialPhone);
  const [draftAvatar, setDraftAvatar] = useState(initialAvatar);
  const [formError, setFormError] = useState<string | null>(null);

  const [isSaving, setIsSaving] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);
  const [activeModal, setActiveModal] = useState<InfoModalKey>(null);

  const openAccountInfoModal = () => {
    setActiveModal("info");
  };

  const openEditProfileModal = () => {
    setDraftName(profileName);
    setDraftPhone(profilePhone);
    setDraftAvatar(profileAvatar);
    setFormError(null);
    setActiveModal("edit");
  };

  const handleSaveAccount = async () => {
    if (isSaving) return;
    setFormError(null);
    const cleanName = draftName.trim();
    const cleanPhone = draftPhone.trim();
    const cleanAvatar = draftAvatar.trim();

    if (!cleanName) {
      setFormError("Nama lengkap tidak boleh kosong.");
      return;
    }
    if (!cleanPhone) {
      setFormError("Nomor HP tidak boleh kosong.");
      return;
    }

    if (
      !/^\+?\d[\d\s()-]*$/.test(cleanPhone) ||
      !/^\+?\d{8,15}$/.test(cleanPhone.replace(/[\s()-]/g, ""))
    ) {
      setFormError("Masukkan nomor HP yang valid (8–15 digit).");
      return;
    }

    if (cleanAvatar) {
      try {
        const url = new URL(cleanAvatar);
        if (
          url.protocol !== "https:" ||
          !url.hostname ||
          url.username ||
          url.password
        ) {
          throw new Error("Invalid URL");
        }
      } catch {
        setFormError("URL foto profil harus menggunakan HTTPS yang valid.");
        return;
      }
    }

    setIsSaving(true);
    try {
      await auth.updateProfile({
        name: cleanName,
        phone: cleanPhone,
        avatar: cleanAvatar,
      });
      setFormError(null);
      setFeedbackBanner("Profil berhasil diperbarui.");
      setActiveModal(null);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Gagal memperbarui profil.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await auth.logout();
      router.replace("/login");
    } catch (err) {
      setFeedbackBanner(err instanceof Error ? err.message : "Gagal keluar.");
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <SafeAreaView style={commonStyles.screen} edges={["top"]}>
      <StatusBar barStyle="dark-content" />
      <ScrollView
        contentContainerStyle={[commonStyles.container, desktop && desktopStyles.focusedContent, { paddingBottom: 32 }]}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 16,
          }}
        >
          <Text style={[{ fontSize: 20, fontWeight: "800", color: colors.text }, desktop && desktopStyles.heading]}>
            Profil
          </Text>
          <Pressable
            onPress={openEditProfileModal}
            style={{
              width: 34,
              height: 34,
              borderRadius: 17,
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ fontSize: 15 }}>⚙</Text>
          </Pressable>
        </View>

        <View style={desktop && desktopStyles.split}>
        <View style={desktop && desktopStyles.column}>
        {/* Kartu Identitas + Tombol Ubah Profil */}
        <View style={[commonStyles.card, { marginBottom: 16 }]}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            {profileAvatar ? (
              <Image
                source={{ uri: profileAvatar }}
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 26,
                  backgroundColor: colors.accentCream,
                }}
                resizeMode="cover"
              />
            ) : (
              <View
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 26,
                  backgroundColor: colors.accentCream,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text
                  style={{
                    fontSize: 19,
                    fontWeight: "800",
                    color: colors.primary,
                  }}
                >
                  {profileName.charAt(0).toUpperCase()}
                </Text>
              </View>
            )}

            <View style={{ flex: 1 }}>
              <Text style={[commonStyles.cardTitle, { fontSize: 15.5 }]}>
                {profileName}
              </Text>
              <Text
                style={{
                  fontSize: 12.5,
                  color: colors.textSecondary,
                  marginTop: 2,
                }}
              >
                {profileEmail}
              </Text>
              <Text
                style={{ fontSize: 12, color: colors.textLight, marginTop: 1 }}
              >
                {profilePhone}
              </Text>
            </View>
          </View>

          <Pressable
            onPress={openEditProfileModal}
            style={[
              commonStyles.secondaryButton,
              { marginTop: 14, paddingVertical: 10, borderRadius: 12 },
            ]}
          >
            <Text style={[commonStyles.secondaryButtonText, { fontSize: 13 }]}>
              ✎ Ubah Profil
            </Text>
          </Pressable>
        </View>

        </View>
        <View style={desktop && desktopStyles.column}>
        {/* Opsi Interaktif */}
        <View
          style={[
            commonStyles.card,
            { padding: 0, overflow: "hidden", marginBottom: 12 },
          ]}
        >
          {auth.isAdminOrAbove ? (
            <Pressable
              onPress={() => router.push("/super-admin")}
              style={{
                paddingHorizontal: 16,
                paddingVertical: 14,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                borderBottomWidth: 1,
                borderBottomColor: colors.border,
                backgroundColor: colors.primarySoft,
              }}
            >
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: 10 }}
              >
                <Text style={{ fontSize: 15 }}>🛡</Text>
                <Text
                  style={{
                    fontSize: 14,
                    color: colors.primary,
                    fontWeight: "700",
                  }}
                >
                  {auth.isSuperAdmin ? "Panel Super Admin" : "Panel Admin"}
                </Text>
              </View>
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
              >
                <Text
                  style={{
                    fontSize: 10.5,
                    fontWeight: "800",
                    color: colors.primary,
                  }}
                >
                  {auth.isSuperAdmin ? "SUPER" : "ADMIN"}
                </Text>
                <Text style={{ color: colors.primary, fontSize: 16 }}>›</Text>
              </View>
            </Pressable>
          ) : null}

          {/* Informasi Akun */}
          <Pressable
            onPress={openAccountInfoModal}
            style={{
              paddingHorizontal: 16,
              paddingVertical: 14,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              borderBottomWidth: 1,
              borderBottomColor: colors.border,
            }}
          >
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 10 }}
            >
              <Text style={{ fontSize: 15 }}>👤</Text>
              <Text
                style={{ fontSize: 14, color: colors.text, fontWeight: "600" }}
              >
                Informasi Akun
              </Text>
            </View>
            <Text style={{ color: colors.textLight, fontSize: 16 }}>›</Text>
          </Pressable>

          {/* Bantuan & FAQ */}
          <Pressable
            onPress={() => setActiveModal("faq")}
            style={{
              paddingHorizontal: 16,
              paddingVertical: 14,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              borderBottomWidth: 1,
              borderBottomColor: colors.border,
            }}
          >
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 10 }}
            >
              <Text
                style={{ fontSize: 15, fontWeight: "800", color: colors.text }}
              >
                ?
              </Text>
              <Text
                style={{ fontSize: 14, color: colors.text, fontWeight: "600" }}
              >
                Bantuan & FAQ
              </Text>
            </View>
            <Text style={{ color: colors.textLight, fontSize: 16 }}>›</Text>
          </Pressable>

          {/* Kebijakan Privasi */}
          <Pressable
            onPress={() => setActiveModal("privacy")}
            style={{
              paddingHorizontal: 16,
              paddingVertical: 14,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              borderBottomWidth: 1,
              borderBottomColor: colors.border,
            }}
          >
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 10 }}
            >
              <Text style={{ fontSize: 15 }}>🔒</Text>
              <Text
                style={{ fontSize: 14, color: colors.text, fontWeight: "600" }}
              >
                Kebijakan Privasi
              </Text>
            </View>
            <Text style={{ color: colors.textLight, fontSize: 16 }}>›</Text>
          </Pressable>

          {/* Syarat & Ketentuan */}
          <Pressable
            onPress={() => setActiveModal("terms")}
            style={{
              paddingHorizontal: 16,
              paddingVertical: 14,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 10 }}
            >
              <Text style={{ fontSize: 15 }}>📄</Text>
              <Text
                style={{ fontSize: 14, color: colors.text, fontWeight: "600" }}
              >
                Syarat & Ketentuan
              </Text>
            </View>
            <Text style={{ color: colors.textLight, fontSize: 16 }}>›</Text>
          </Pressable>
        </View>

        {feedbackBanner ? (
          <View
            style={{
              backgroundColor: colors.primarySoft,
              borderRadius: 12,
              paddingHorizontal: 14,
              paddingVertical: 10,
              marginBottom: 14,
            }}
          >
            <Text
              style={{
                fontSize: 12.5,
                color: colors.primary,
                fontWeight: "600",
              }}
            >
              {feedbackBanner}
            </Text>
          </View>
        ) : null}

        {/* Tombol Keluar */}
        <Pressable
          onPress={handleLogout}
          disabled={isLoggingOut}
          style={[
            commonStyles.secondaryButton,
            {
              borderColor: colors.border,
              marginTop: 4,
              opacity: isLoggingOut ? 0.7 : 1,
            },
          ]}
        >
          <Text
            style={{
              color: colors.dangerText,
              fontSize: 14,
              fontWeight: "700",
            }}
          >
            {isLoggingOut ? "Memproses..." : "Keluar"}
          </Text>
        </Pressable>
        </View>
        </View>
      </ScrollView>

      {/* Modal Detail Info Akun, Ubah Profil, & Informasi */}
      <Modal
        visible={activeModal !== null}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!isSaving) setActiveModal(null);
        }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "web" ? undefined : "padding"}
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.45)",
            justifyContent: "center",
            padding: 20,
          }}
        >
          <ScrollView
            style={[
              commonStyles.card,
              {
                padding: 0,
                width: "100%",
                maxWidth: 480,
                maxHeight: "100%",
                alignSelf: "center",
                flexGrow: 0,
                flexShrink: 1,
              },
            ]}
            contentContainerStyle={{ padding: 20 }}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
          >
            {activeModal === "info" ? (
              <>
                <Text style={commonStyles.cardTitle}>Informasi Akun</Text>
                <Text
                  style={[
                    commonStyles.cardText,
                    { marginTop: 4, marginBottom: 14 },
                  ]}
                >
                  Detail akun terdaftar di AntriYuk.
                </Text>

                <View style={{ gap: 10, marginBottom: 18 }}>
                  <View>
                    <Text style={{ fontSize: 11.5, color: colors.textLight }}>
                      Nama Lengkap
                    </Text>
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: "700",
                        color: colors.text,
                        marginTop: 2,
                      }}
                    >
                      {profileName}
                    </Text>
                  </View>

                  <View>
                    <Text style={{ fontSize: 11.5, color: colors.textLight }}>
                      Email
                    </Text>
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: "700",
                        color: colors.text,
                        marginTop: 2,
                      }}
                    >
                      {profileEmail}
                    </Text>
                  </View>

                  <View>
                    <Text style={{ fontSize: 11.5, color: colors.textLight }}>
                      Nomor HP
                    </Text>
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: "700",
                        color: colors.text,
                        marginTop: 2,
                      }}
                    >
                      {profilePhone}
                    </Text>
                  </View>
                </View>

                <View style={{ flexDirection: "row", gap: 10 }}>
                  <Pressable
                    onPress={() => setActiveModal(null)}
                    style={[commonStyles.secondaryButton, { flex: 1 }]}
                  >
                    <Text style={commonStyles.secondaryButtonText}>Tutup</Text>
                  </Pressable>
                  <Pressable
                    onPress={openEditProfileModal}
                    style={[commonStyles.button, { flex: 1 }]}
                  >
                    <Text style={commonStyles.buttonText}>Ubah Profil</Text>
                  </Pressable>
                </View>
              </>
            ) : null}

            {activeModal === "edit" ? (
              <>
                <Text style={commonStyles.cardTitle}>Ubah Profil</Text>
                <Text
                  style={[
                    commonStyles.cardText,
                    { marginTop: 4, marginBottom: 14 },
                  ]}
                >
                  Perbarui nama, nomor HP, atau foto profil Anda.
                </Text>

                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "700",
                    color: colors.text,
                    marginBottom: 8,
                  }}
                >
                  Pilih Foto Profil
                </Text>
                <View
                  style={{ flexDirection: "row", gap: 10, marginBottom: 10 }}
                >
                  {AVATAR_PRESETS.map((presetUrl) => {
                    const selected = draftAvatar === presetUrl;
                    return (
                      <Pressable
                        key={presetUrl}
                        onPress={() => setDraftAvatar(presetUrl)}
                        disabled={isSaving}
                        style={{
                          borderRadius: 24,
                          padding: 2,
                          borderWidth: 2,
                          borderColor: selected
                            ? colors.primary
                            : "transparent",
                        }}
                      >
                        <Image
                          source={{ uri: presetUrl }}
                          style={{
                            width: 44,
                            height: 44,
                            borderRadius: 22,
                            backgroundColor: colors.secondary,
                          }}
                        />
                      </Pressable>
                    );
                  })}
                  <Pressable
                    onPress={() => setDraftAvatar("")}
                    disabled={isSaving}
                    style={{
                      height: 48,
                      paddingHorizontal: 12,
                      borderRadius: 12,
                      backgroundColor: colors.secondary,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: "700",
                        color: colors.textSecondary,
                      }}
                    >
                      Inisial
                    </Text>
                  </Pressable>
                </View>

                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "700",
                    color: colors.text,
                    marginBottom: 4,
                  }}
                >
                  URL Foto Profil (Opsional)
                </Text>
                <TextInput
                  value={draftAvatar}
                  onChangeText={setDraftAvatar}
                  editable={!isSaving}
                  placeholder="https://..."
                  placeholderTextColor={colors.textLight}
                  autoCapitalize="none"
                  style={[commonStyles.input, { marginBottom: 12 }]}
                />

                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "700",
                    color: colors.text,
                    marginBottom: 4,
                  }}
                >
                  Nama Lengkap
                </Text>
                <TextInput
                  value={draftName}
                  onChangeText={setDraftName}
                  editable={!isSaving}
                  placeholder="Nama lengkap"
                  placeholderTextColor={colors.textLight}
                  style={[commonStyles.input, { marginBottom: 12 }]}
                />

                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "700",
                    color: colors.text,
                    marginBottom: 4,
                  }}
                >
                  Email (tidak dapat diubah)
                </Text>
                <TextInput
                  value={profileEmail}
                  editable={false}
                  placeholder="nama@email.com"
                  placeholderTextColor={colors.textLight}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  style={[commonStyles.input, { marginBottom: 12 }]}
                />

                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "700",
                    color: colors.text,
                    marginBottom: 4,
                  }}
                >
                  Nomor HP
                </Text>
                <TextInput
                  value={draftPhone}
                  onChangeText={setDraftPhone}
                  editable={!isSaving}
                  placeholder="+62 812..."
                  placeholderTextColor={colors.textLight}
                  keyboardType="phone-pad"
                  style={[
                    commonStyles.input,
                    { marginBottom: formError ? 8 : 18 },
                  ]}
                />

                {formError ? (
                  <Text
                    style={{
                      fontSize: 12,
                      color: colors.dangerText,
                      fontWeight: "600",
                      marginBottom: 14,
                    }}
                  >
                    {formError}
                  </Text>
                ) : null}

                <View style={{ flexDirection: "row", gap: 10 }}>
                  <Pressable
                    onPress={() => setActiveModal(null)}
                    disabled={isSaving}
                    style={[
                      commonStyles.secondaryButton,
                      { flex: 1, opacity: isSaving ? 0.7 : 1 },
                    ]}
                  >
                    <Text style={commonStyles.secondaryButtonText}>Batal</Text>
                  </Pressable>
                  <Pressable
                    onPress={handleSaveAccount}
                    disabled={isSaving}
                    style={[
                      commonStyles.button,
                      { flex: 1, opacity: isSaving ? 0.7 : 1 },
                    ]}
                  >
                    <Text style={commonStyles.buttonText}>
                      {isSaving ? "Menyimpan..." : "Simpan"}
                    </Text>
                  </Pressable>
                </View>
              </>
            ) : null}

            {activeModal === "faq" ? (
              <>
                <Text style={commonStyles.cardTitle}>Bantuan & FAQ</Text>
                <Text
                  style={[
                    commonStyles.cardText,
                    { marginTop: 10, fontWeight: "700", color: colors.text },
                  ]}
                >
                  1. Bagaimana cara mengambil nomor antrean?
                </Text>
                <Text style={[commonStyles.cardText, { marginTop: 4 }]}>
                  Pilih tempat layanan di Beranda, pilih jenis layanan, lalu
                  tekan Ambil Antrean.
                </Text>
                <Text
                  style={[
                    commonStyles.cardText,
                    { marginTop: 12, fontWeight: "700", color: colors.text },
                  ]}
                >
                  2. Bagaimana memantau giliran saya?
                </Text>
                <Text
                  style={[
                    commonStyles.cardText,
                    { marginTop: 4, marginBottom: 18 },
                  ]}
                >
                  Buka menu Antrean atau Tiket Antrean untuk melihat posisi dan
                  estimasi waktu tunggu.
                </Text>
                <Pressable
                  style={commonStyles.button}
                  onPress={() => setActiveModal(null)}
                >
                  <Text style={commonStyles.buttonText}>Tutup</Text>
                </Pressable>
              </>
            ) : null}

            {activeModal === "privacy" ? (
              <>
                <Text style={commonStyles.cardTitle}>Kebijakan Privasi</Text>
                <Text
                  style={[
                    commonStyles.cardText,
                    { marginTop: 10, marginBottom: 18 },
                  ]}
                >
                  AntriYuk hanya menggunakan informasi nama, kontak, dan status
                  antrean Anda untuk keperluan pemesanan tiket serta pembaruan
                  giliran layanan. Kami tidak membagikan data pribadi Anda
                  kepada pihak ketiga tanpa izin.
                </Text>
                <Pressable
                  style={commonStyles.button}
                  onPress={() => setActiveModal(null)}
                >
                  <Text style={commonStyles.buttonText}>Mengerti</Text>
                </Pressable>
              </>
            ) : null}

            {activeModal === "terms" ? (
              <>
                <Text style={commonStyles.cardTitle}>Syarat & Ketentuan</Text>
                <Text
                  style={[
                    commonStyles.cardText,
                    { marginTop: 10, marginBottom: 18 },
                  ]}
                >
                  Pengguna diharapkan hadir di lokasi layanan sebelum nomor
                  antrean dipanggil. Estimasi waktu tunggu bersifat perkiraan
                  berdasarkan jumlah antrean aktif di loket.
                </Text>
                <Pressable
                  style={commonStyles.button}
                  onPress={() => setActiveModal(null)}
                >
                  <Text style={commonStyles.buttonText}>Setuju</Text>
                </Pressable>
              </>
            ) : null}
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}
