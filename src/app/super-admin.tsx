import { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StatusBar,
  Alert,
  Platform,
  TextInput,
  KeyboardAvoidingView,
  Keyboard,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { colors, commonStyles, desktopStyles } from "../styles/theme";
import { useDesktopLayout } from "../hooks/useDesktopLayout";
import { useAuth, type UserRole } from "../context/AuthContext";
import {
  clearAuditLogsSuperAdmin,
  createPlaceWithService,
  deleteAuditLogSuperAdmin,
  deleteQueueTicket,
  fetchAllProfiles,
  fetchAllQueuesAdmin,
  fetchAuditLogs,
  fetchPlacesWithServices,
  togglePlaceOpen,
  updateQueueStatusAdmin,
  updateUserRoleSuperAdmin,
  type AuditLogRecord,
  type ProfileRecord,
} from "../services/antriyukApi";
import type { PlaceItem } from "../data/places";
import type { Queue, QueueStatus } from "../data/queues";

type AdminTab = "ringkasan" | "antrean" | "tempat" | "pengguna" | "audit";

type QueueWithUser = Queue & { userName?: string; userEmail?: string };

const ROLE_BADGE: Record<string, { bg: string; text: string; label: string }> =
  {
    super_admin: { bg: "#263B28", text: "#FFFFFF", label: "SUPER ADMIN" },
    admin: { bg: "#DBEAFE", text: "#1E40AF", label: "ADMIN" },
    user: { bg: "#F3ECD8", text: "#526054", label: "USER" },
  };

function getErrorMessage(error: unknown, fallback: string): string {
  if (
    error &&
    typeof error === "object" &&
    "message" in error &&
    typeof error.message === "string" &&
    error.message.trim()
  ) {
    return error.message;
  }
  return fallback;
}

export default function SuperAdminScreen() {
  const { desktop } = useDesktopLayout();
  const router = useRouter();
  const { isReady, userId, userEmail, userRole, isSuperAdmin, isAdminOrAbove } =
    useAuth();
  const [tab, setTab] = useState<AdminTab>("ringkasan");
  const [loading, setLoading] = useState(true);
  const [profiles, setProfiles] = useState<ProfileRecord[]>([]);
  const [places, setPlaces] = useState<PlaceItem[]>([]);
  const [queues, setQueues] = useState<QueueWithUser[]>([]);
  const [logs, setLogs] = useState<AuditLogRecord[]>([]);
  const [busyId, setBusyId] = useState<string | number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [auditError, setAuditError] = useState<string | null>(null);
  const mutationLock = useRef(false);
  const isBusy = busyId !== null;

  // Form tambah tempat & layanan
  const [newPlaceName, setNewPlaceName] = useState("");
  const [newCategory, setNewCategory] = useState("Kesehatan");
  const [newAddress, setNewAddress] = useState("");
  const [newHours, setNewHours] = useState("08.00 - 17.00 WIB");
  const [newServiceName, setNewServiceName] = useState("");
  const [newPrefix, setNewPrefix] = useState("A");

  useEffect(() => {
    if (isReady && !isAdminOrAbove) {
      router.replace("/(tabs)/profile");
    }
  }, [isReady, isAdminOrAbove, router]);

  const refreshAuditLogs = useCallback(async () => {
    if (!isSuperAdmin) {
      setLogs([]);
      setAuditError(null);
      return;
    }
    try {
      setLogs(await fetchAuditLogs());
      setAuditError(null);
    } catch {
      setAuditError("Gagal memuat audit log. Muat ulang untuk mencoba lagi.");
    }
  }, [isSuperAdmin]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [pList, placeList, qList] = await Promise.all([
        fetchAllProfiles(),
        fetchPlacesWithServices(),
        fetchAllQueuesAdmin(),
      ]);
      setProfiles(pList);
      setPlaces(placeList);
      setQueues(qList);

      await refreshAuditLogs();
    } catch (err: unknown) {
      setErrorMsg(getErrorMessage(err, "Gagal memuat data panel."));
    } finally {
      setLoading(false);
    }
  }, [refreshAuditLogs]);

  useFocusEffect(
    useCallback(() => {
      if (isReady && isAdminOrAbove && !mutationLock.current) {
        void loadAll();
      }
    }, [isReady, isAdminOrAbove, loadAll]),
  );

  const notify = (title: string, msg: string) => {
    if (Platform.OS === "web") window.alert(`${title}\n\n${msg}`);
    else Alert.alert(title, msg);
  };

  const confirmAction = (title: string, msg: string, onYes: () => void) => {
    if (Platform.OS === "web") {
      if (window.confirm(msg)) onYes();
      return;
    }
    Alert.alert(title, msg, [
      { text: "Batal", style: "cancel" },
      { text: "Lanjutkan", style: "destructive", onPress: onYes },
    ]);
  };

  const actor = { id: userId, email: userEmail, role: userRole };

  const beginMutation = (id: string | number, superOnly = false) => {
    if (
      !isReady ||
      !userId ||
      !isAdminOrAbove ||
      loading ||
      mutationLock.current ||
      (superOnly && !isSuperAdmin)
    )
      return false;
    mutationLock.current = true;
    setBusyId(id);
    return true;
  };

  const endMutation = () => {
    mutationLock.current = false;
    setBusyId(null);
  };

  const handleQueueStatus = async (q: QueueWithUser, status: QueueStatus) => {
    if (!beginMutation(`q-${q.id}`)) return;
    try {
      await updateQueueStatusAdmin(q.id, status, actor);
      setQueues((prev) =>
        prev.map((item) =>
          item.id === q.id
            ? {
                ...item,
                status,
                position:
                  status === "Dipanggil"
                    ? 1
                    : status === "Selesai" || status === "Dibatalkan"
                      ? 0
                      : item.position,
              }
            : item,
        ),
      );
      await refreshAuditLogs();
    } catch (err: unknown) {
      notify("Gagal", getErrorMessage(err, "Gagal mengubah status antrean."));
    } finally {
      endMutation();
    }
  };

  const handleDeleteQueue = (q: QueueWithUser) => {
    if (isBusy) return;
    confirmAction(
      "Hapus Tiket",
      `Hapus permanen tiket ${q.number} (${q.placeName}) dari database?`,
      async () => {
        if (!beginMutation(`qd-${q.id}`)) return;
        try {
          await deleteQueueTicket(q.id);
          setQueues((prev) => prev.filter((item) => item.id !== q.id));
          await refreshAuditLogs();
        } catch (err: unknown) {
          notify("Gagal Hapus", getErrorMessage(err, "Gagal menghapus tiket."));
        } finally {
          endMutation();
        }
      },
    );
  };

  const handleTogglePlace = async (p: PlaceItem) => {
    if (!beginMutation(`p-${p.id}`)) return;
    try {
      await togglePlaceOpen(String(p.id), !p.isOpen, actor);
      setPlaces((prev) =>
        prev.map((item) =>
          item.id === p.id ? { ...item, isOpen: !item.isOpen } : item,
        ),
      );
      await refreshAuditLogs();
    } catch (err: unknown) {
      notify("Gagal", getErrorMessage(err, "Gagal mengubah status tempat."));
    } finally {
      endMutation();
    }
  };

  const handleCreatePlace = async () => {
    if (isBusy) return;
    if (
      !newPlaceName.trim() ||
      !newCategory.trim() ||
      !newAddress.trim() ||
      !newHours.trim() ||
      !newServiceName.trim()
    ) {
      notify(
        "Lengkapi Form",
        "Nama tempat, kategori, alamat, jam buka, dan nama layanan wajib diisi.",
      );
      return;
    }
    if (!/^[A-Z]$/.test(newPrefix.trim())) {
      notify("Prefix Tidak Valid", "Prefix antrean harus satu huruf A–Z.");
      return;
    }
    if (!beginMutation("create-place")) return;
    Keyboard.dismiss();
    try {
      await createPlaceWithService({
        name: newPlaceName.trim(),
        category: newCategory.trim(),
        address: newAddress.trim(),
        hours: newHours.trim(),
        serviceName: newServiceName.trim(),
        prefix: newPrefix.trim(),
        actor,
      });
      setNewPlaceName("");
      setNewAddress("");
      setNewServiceName("");
      setNewPrefix("A");
      await loadAll();
      notify(
        "Berhasil",
        "Tempat pelayanan & layanan baru berhasil ditambahkan.",
      );
    } catch (err: unknown) {
      notify("Gagal", getErrorMessage(err, "Gagal menambah tempat pelayanan."));
    } finally {
      endMutation();
    }
  };

  const handleChangeRole = async (target: ProfileRecord, newRole: UserRole) => {
    if (!isSuperAdmin || target.id === userId || target.role === newRole)
      return;
    if (!beginMutation(target.id, true)) return;
    try {
      const updated = await updateUserRoleSuperAdmin(target.id, newRole);
      setProfiles((prev) =>
        prev.map((p) =>
          p.id === target.id ? { ...p, role: updated.role } : p,
        ),
      );
      await refreshAuditLogs();
      notify(
        "Role Diperbarui",
        `${target.email || target.name} sekarang memiliki role ${newRole.toUpperCase()}.`,
      );
    } catch (err: unknown) {
      notify("Gagal", getErrorMessage(err, "Tidak dapat mengubah role."));
    } finally {
      endMutation();
    }
  };

  const handleDeleteLog = (logId: number) => {
    if (!isSuperAdmin || isBusy) return;
    confirmAction(
      "Hapus Audit Log",
      `Hapus permanen catatan audit #${logId}?`,
      async () => {
        if (!beginMutation(`l-${logId}`, true)) return;
        try {
          await deleteAuditLogSuperAdmin(logId);
          setLogs((prev) => prev.filter((l) => l.id !== logId));
        } catch (err: unknown) {
          notify(
            "Gagal Hapus",
            getErrorMessage(err, "Gagal menghapus audit log."),
          );
        } finally {
          endMutation();
        }
      },
    );
  };

  const handleClearLogs = () => {
    if (!isSuperAdmin || isBusy || logs.length === 0) return;
    confirmAction(
      "Bersihkan Audit Log",
      "Hapus SEMUA catatan audit log secara permanen?",
      async () => {
        if (!beginMutation("clear", true)) return;
        try {
          await clearAuditLogsSuperAdmin();
          setLogs([]);
        } catch (err: unknown) {
          notify(
            "Gagal",
            getErrorMessage(err, "Gagal membersihkan audit log."),
          );
        } finally {
          endMutation();
        }
      },
    );
  };

  if (!isReady || !isAdminOrAbove) return null;

  const activeQueuesCount = queues.filter(
    (q) => q.status === "Menunggu" || q.status === "Dipanggil",
  ).length;
  const doneQueuesCount = queues.filter((q) => q.status === "Selesai").length;

  const tabs: { key: AdminTab; label: string }[] = [
    { key: "ringkasan", label: "Ringkasan" },
    { key: "antrean", label: `Antrean (${queues.length})` },
    { key: "tempat", label: "Tempat" },
    { key: "pengguna", label: "User" },
    ...(isSuperAdmin ? [{ key: "audit" as const, label: "Audit" }] : []),
  ];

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
            desktop && desktopStyles.content,
            { paddingBottom: 36 },
          ]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          {/* Header */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 14,
              gap: 10,
            }}
          >
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 10 }}
            >
              <Pressable
                onPress={() => router.back()}
                disabled={isBusy}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: colors.surface,
                  borderWidth: 1,
                  borderColor: colors.border,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "700",
                    color: colors.text,
                  }}
                >
                  ←
                </Text>
              </Pressable>
              <Text
                style={[{ fontSize: 19, fontWeight: "800", color: colors.text }, desktop && desktopStyles.heading]}
              >
                {isSuperAdmin ? "Panel Super Admin" : "Panel Admin"}
              </Text>
            </View>

            <View
              style={{
                backgroundColor: isSuperAdmin ? colors.primary : "#DBEAFE",
                paddingHorizontal: 10,
                paddingVertical: 4,
                borderRadius: 999,
              }}
            >
              <Text
                style={{
                  color: isSuperAdmin ? "#FFFFFF" : "#1E40AF",
                  fontSize: 11,
                  fontWeight: "800",
                }}
              >
                {isSuperAdmin ? "SUPER ADMIN" : "ADMIN"}
              </Text>
            </View>
          </View>

          {errorMsg ? (
            <View
              style={{
                backgroundColor: colors.dangerBg,
                borderWidth: 1,
                borderColor: "#F5C2C2",
                borderRadius: 12,
                padding: 12,
                marginBottom: 12,
              }}
            >
              <Text style={{ color: colors.dangerText, fontSize: 13 }}>
                {errorMsg}
              </Text>
              <Pressable
                style={[commonStyles.secondaryButton, { marginTop: 10 }]}
                disabled={isBusy || loading}
                onPress={() => void loadAll()}
              >
                <Text style={commonStyles.secondaryButtonText}>Coba Lagi</Text>
              </Pressable>
            </View>
          ) : null}

          {/* Tabs */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginBottom: 16 }}
          >
            <View style={{ flexDirection: "row", gap: 8 }}>
              {tabs.map((t) => {
                const active = tab === t.key;
                return (
                  <Pressable
                    key={t.key}
                    onPress={() => setTab(t.key)}
                    disabled={isBusy}
                    style={{
                      paddingHorizontal: 14,
                      paddingVertical: 8,
                      borderRadius: 999,
                      borderWidth: 1,
                      borderColor: active ? colors.primary : colors.border,
                      backgroundColor: active ? colors.primary : colors.surface,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 12.5,
                        fontWeight: "700",
                        color: active ? "#FFFFFF" : colors.textSecondary,
                      }}
                    >
                      {t.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>

          {loading ? (
            <View
              style={[
                commonStyles.card,
                { alignItems: "center", paddingVertical: 28 },
              ]}
            >
              <Text style={commonStyles.cardText}>Memuat data...</Text>
            </View>
          ) : null}

          {isBusy && !loading ? (
            <Text style={[commonStyles.cardText, { marginBottom: 10 }]}>
              Memproses perubahan...
            </Text>
          ) : null}

          {/* RINGKASAN */}
          {!loading && !errorMsg && tab === "ringkasan" ? (
            <View style={[{ gap: 12 }, desktop && desktopStyles.split]}>
              <View style={[{ flexDirection: "row", gap: 12 }, desktop && desktopStyles.column]}>
                <View style={[commonStyles.card, { flex: 1 }]}>
                  <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                    Pengguna
                  </Text>
                  <Text
                    style={{
                      fontSize: 26,
                      fontWeight: "800",
                      color: colors.primary,
                      marginTop: 4,
                    }}
                  >
                    {profiles.length}
                  </Text>
                </View>
                <View style={[commonStyles.card, { flex: 1 }]}>
                  <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                    Tempat
                  </Text>
                  <Text
                    style={{
                      fontSize: 26,
                      fontWeight: "800",
                      color: colors.primary,
                      marginTop: 4,
                    }}
                  >
                    {places.length}
                  </Text>
                </View>
              </View>
              <View style={[{ flexDirection: "row", gap: 12 }, desktop && desktopStyles.column]}>
                <View style={[commonStyles.card, { flex: 1 }]}>
                  <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                    Antrean Aktif
                  </Text>
                  <Text
                    style={{
                      fontSize: 26,
                      fontWeight: "800",
                      color: "#92400E",
                      marginTop: 4,
                    }}
                  >
                    {activeQueuesCount}
                  </Text>
                </View>
                <View style={[commonStyles.card, { flex: 1 }]}>
                  <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                    Antrean Selesai
                  </Text>
                  <Text
                    style={{
                      fontSize: 26,
                      fontWeight: "800",
                      color: colors.successText,
                      marginTop: 4,
                    }}
                  >
                    {doneQueuesCount}
                  </Text>
                </View>
              </View>
            </View>
          ) : null}

          {/* ANTREAN (Super Admin & Admin) */}
          {!loading && !errorMsg && tab === "antrean" ? (
            <View style={[{ gap: 10 }, desktop && desktopStyles.grid]}>
              {queues.length === 0 ? (
                <View
                  style={[
                    commonStyles.card,
                    { alignItems: "center", paddingVertical: 28 },
                  ]}
                >
                  <Text style={commonStyles.cardText}>
                    Belum ada antrean di database.
                  </Text>
                </View>
              ) : (
                queues.map((q) => (
                  <View key={q.id} style={[commonStyles.card, desktop && desktopStyles.half]}>
                    <View
                      style={{
                        flexDirection: "row",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <View style={{ flex: 1 }}>
                        <Text
                          style={{
                            fontSize: 16,
                            fontWeight: "800",
                            color: colors.text,
                          }}
                        >
                          {q.number} · {q.placeName}
                        </Text>
                        <Text
                          style={{
                            fontSize: 12.5,
                            color: colors.textSecondary,
                          }}
                        >
                          {q.serviceName} ·{" "}
                          {q.userEmail || q.userName || "Tanpa akun"}
                        </Text>
                      </View>
                      <View
                        style={{
                          backgroundColor:
                            q.status === "Dibatalkan"
                              ? colors.dangerBg
                              : colors.successBg,
                          paddingHorizontal: 10,
                          paddingVertical: 4,
                          borderRadius: 999,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 11,
                            fontWeight: "700",
                            color:
                              q.status === "Dibatalkan"
                                ? colors.dangerText
                                : colors.successText,
                          }}
                        >
                          {q.status}
                        </Text>
                      </View>
                    </View>

                    <View
                      style={{
                        flexDirection: "row",
                        flexWrap: "wrap",
                        gap: 8,
                        marginTop: 12,
                      }}
                    >
                      {q.status === "Menunggu" ? (
                        <Pressable
                          onPress={() => void handleQueueStatus(q, "Dipanggil")}
                          disabled={isBusy}
                          style={{
                            paddingHorizontal: 12,
                            paddingVertical: 6,
                            borderRadius: 999,
                            backgroundColor: colors.primary,
                          }}
                        >
                          <Text
                            style={{
                              color: "#FFFFFF",
                              fontSize: 12,
                              fontWeight: "700",
                            }}
                          >
                            Panggil
                          </Text>
                        </Pressable>
                      ) : null}
                      {q.status === "Menunggu" || q.status === "Dipanggil" ? (
                        <>
                          <Pressable
                            onPress={() => void handleQueueStatus(q, "Selesai")}
                            disabled={isBusy}
                            style={{
                              paddingHorizontal: 12,
                              paddingVertical: 6,
                              borderRadius: 999,
                              backgroundColor: colors.successBg,
                            }}
                          >
                            <Text
                              style={{
                                color: colors.successText,
                                fontSize: 12,
                                fontWeight: "700",
                              }}
                            >
                              Selesai
                            </Text>
                          </Pressable>
                          <Pressable
                            onPress={() =>
                              confirmAction(
                                "Batalkan Antrean",
                                `Batalkan tiket ${q.number}?`,
                                () => void handleQueueStatus(q, "Dibatalkan"),
                              )
                            }
                            disabled={isBusy}
                            style={{
                              paddingHorizontal: 12,
                              paddingVertical: 6,
                              borderRadius: 999,
                              backgroundColor: "#FEF3C7",
                            }}
                          >
                            <Text
                              style={{
                                color: "#92400E",
                                fontSize: 12,
                                fontWeight: "700",
                              }}
                            >
                              Batalkan
                            </Text>
                          </Pressable>
                        </>
                      ) : null}
                      <Pressable
                        onPress={() => handleDeleteQueue(q)}
                        disabled={isBusy}
                        style={{
                          paddingHorizontal: 12,
                          paddingVertical: 6,
                          borderRadius: 999,
                          backgroundColor: colors.dangerBg,
                          borderWidth: 1,
                          borderColor: "#F5C2C2",
                        }}
                      >
                        <Text
                          style={{
                            color: colors.dangerText,
                            fontSize: 12,
                            fontWeight: "700",
                          }}
                        >
                          Hapus
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                ))
              )}
            </View>
          ) : null}

          {/* TEMPAT & LAYANAN (Super Admin & Admin) */}
          {!loading && !errorMsg && tab === "tempat" ? (
            <View style={{ gap: 14 }}>
              <View style={[commonStyles.card, { gap: 10 }]}>
                <Text style={commonStyles.cardTitle}>
                  Tambah Tempat & Layanan Baru
                </Text>
                <TextInput
                  value={newPlaceName}
                  editable={!isBusy}
                  onChangeText={setNewPlaceName}
                  placeholder="Nama tempat (mis. Puskesmas Banda Raya)"
                  placeholderTextColor={colors.textLight}
                  style={commonStyles.input}
                />
                <TextInput
                  value={newCategory}
                  editable={!isBusy}
                  onChangeText={setNewCategory}
                  placeholder="Kategori (Kesehatan / Kecantikan / Otomotif)"
                  placeholderTextColor={colors.textLight}
                  style={commonStyles.input}
                />
                <TextInput
                  value={newAddress}
                  editable={!isBusy}
                  onChangeText={setNewAddress}
                  placeholder="Alamat lengkap"
                  placeholderTextColor={colors.textLight}
                  style={commonStyles.input}
                />
                <TextInput
                  value={newHours}
                  editable={!isBusy}
                  onChangeText={setNewHours}
                  placeholder="Jam buka (mis. 08.00 - 17.00 WIB)"
                  placeholderTextColor={colors.textLight}
                  style={commonStyles.input}
                />
                <View style={{ flexDirection: "row", gap: 8 }}>
                  <TextInput
                    value={newServiceName}
                    editable={!isBusy}
                    onChangeText={setNewServiceName}
                    placeholder="Layanan pertama (mis. Poli Umum)"
                    placeholderTextColor={colors.textLight}
                    style={[commonStyles.input, { flex: 1 }]}
                  />
                  <TextInput
                    value={newPrefix}
                    editable={!isBusy}
                    onChangeText={(t) =>
                      setNewPrefix(
                        t
                          .toUpperCase()
                          .replace(/[^A-Z]/g, "")
                          .slice(0, 1),
                      )
                    }
                    autoCapitalize="characters"
                    placeholder="A"
                    placeholderTextColor={colors.textLight}
                    maxLength={1}
                    style={[
                      commonStyles.input,
                      { width: 52, textAlign: "center" },
                    ]}
                  />
                </View>
                <Pressable
                  style={[
                    commonStyles.button,
                    {
                      paddingVertical: 12,
                      opacity: busyId === "create-place" ? 0.6 : 1,
                    },
                  ]}
                  disabled={isBusy}
                  onPress={() => void handleCreatePlace()}
                >
                  <Text style={commonStyles.buttonText}>
                    {busyId === "create-place"
                      ? "Menyimpan..."
                      : "Tambah Tempat"}
                  </Text>
                </Pressable>
              </View>

              {places.map((p) => (
                <View
                  key={String(p.id)}
                  style={[
                    commonStyles.card,
                    {
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 10,
                    },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[commonStyles.cardTitle, { fontSize: 14.5 }]}>
                      {p.name}
                    </Text>
                    <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                      {p.category} · {p.services.length} layanan
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => void handleTogglePlace(p)}
                    disabled={isBusy}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      borderRadius: 999,
                      backgroundColor: p.isOpen
                        ? colors.successBg
                        : colors.dangerBg,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: "700",
                        color: p.isOpen
                          ? colors.successText
                          : colors.dangerText,
                      }}
                    >
                      {p.isOpen ? "Buka" : "Tutup"}
                    </Text>
                  </Pressable>
                </View>
              ))}
            </View>
          ) : null}

          {/* PENGGUNA (Admin hanya lihat; Super Admin bisa ubah role) */}
          {!loading && !errorMsg && tab === "pengguna" ? (
            <View style={{ gap: 10 }}>
              {profiles.map((p) => {
                const badge = ROLE_BADGE[p.role] ?? ROLE_BADGE.user;
                return (
                  <View key={p.id} style={commonStyles.card}>
                    <View
                      style={{
                        flexDirection: "row",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 10,
                      }}
                    >
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[commonStyles.cardTitle, { fontSize: 14.5 }]}
                        >
                          {p.name || "Pengguna"}
                        </Text>
                        <Text
                          style={{
                            fontSize: 12.5,
                            color: colors.textSecondary,
                          }}
                        >
                          {p.email || "-"}
                        </Text>
                        {p.phone ? (
                          <Text
                            style={{ fontSize: 11.5, color: colors.textLight }}
                          >
                            {p.phone}
                          </Text>
                        ) : null}
                      </View>
                      <View
                        style={{
                          backgroundColor: badge.bg,
                          paddingHorizontal: 10,
                          paddingVertical: 4,
                          borderRadius: 999,
                        }}
                      >
                        <Text
                          style={{
                            color: badge.text,
                            fontSize: 10.5,
                            fontWeight: "800",
                          }}
                        >
                          {badge.label}
                        </Text>
                      </View>
                    </View>

                    {isSuperAdmin && p.id !== userId ? (
                      <View
                        style={{
                          flexDirection: "row",
                          gap: 8,
                          marginTop: 12,
                          paddingTop: 10,
                          borderTopWidth: 1,
                          borderTopColor: colors.border,
                          flexWrap: "wrap",
                        }}
                      >
                        {(
                          [
                            { role: "user", label: "User" },
                            { role: "admin", label: "Admin" },
                            { role: "super_admin", label: "Super Admin" },
                          ] as const
                        ).map((opt) => {
                          const selected = p.role === opt.role;
                          return (
                            <Pressable
                              key={opt.role}
                              disabled={selected || isBusy}
                              onPress={() =>
                                confirmAction(
                                  "Ubah Role",
                                  `Ubah role ${p.email || p.name || "pengguna"} menjadi ${opt.label}?`,
                                  () => void handleChangeRole(p, opt.role),
                                )
                              }
                              style={{
                                paddingHorizontal: 12,
                                paddingVertical: 6,
                                borderRadius: 999,
                                borderWidth: 1,
                                borderColor: selected
                                  ? colors.primary
                                  : colors.borderStrong,
                                backgroundColor: selected
                                  ? colors.primary
                                  : colors.surface,
                                opacity: busyId === p.id ? 0.5 : 1,
                              }}
                            >
                              <Text
                                style={{
                                  fontSize: 12,
                                  fontWeight: "700",
                                  color: selected ? "#FFFFFF" : colors.text,
                                }}
                              >
                                {opt.label}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </View>
          ) : null}

          {/* AUDIT LOG (KHUSUS SUPER ADMIN) */}
          {!loading && !errorMsg && isSuperAdmin && tab === "audit" ? (
            <View style={{ gap: 10 }}>
              {auditError ? (
                <View style={[commonStyles.card, { gap: 8 }]}>
                  <Text style={{ color: colors.dangerText }}>{auditError}</Text>
                  <Pressable
                    style={commonStyles.secondaryButton}
                    disabled={isBusy}
                    onPress={() => void loadAll()}
                  >
                    <Text style={commonStyles.secondaryButtonText}>
                      Muat Ulang
                    </Text>
                  </Pressable>
                </View>
              ) : null}
              {!auditError && logs.length > 0 ? (
                <View style={{ alignItems: "flex-end" }}>
                  <Pressable
                    onPress={handleClearLogs}
                    disabled={isBusy}
                    style={{
                      paddingHorizontal: 14,
                      paddingVertical: 7,
                      borderRadius: 999,
                      backgroundColor: colors.dangerBg,
                      borderWidth: 1,
                      borderColor: "#F5C2C2",
                    }}
                  >
                    <Text
                      style={{
                        color: colors.dangerText,
                        fontSize: 12,
                        fontWeight: "700",
                      }}
                    >
                      Bersihkan Semua Log
                    </Text>
                  </Pressable>
                </View>
              ) : null}

              {auditError ? null : logs.length === 0 ? (
                <View
                  style={[
                    commonStyles.card,
                    { alignItems: "center", paddingVertical: 28 },
                  ]}
                >
                  <Text style={commonStyles.cardText}>
                    Belum ada catatan aktivitas.
                  </Text>
                </View>
              ) : (
                logs.map((log) => (
                  <View key={log.id} style={commonStyles.card}>
                    <View
                      style={{
                        flexDirection: "row",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <View
                        style={{
                          backgroundColor: colors.secondary,
                          paddingHorizontal: 8,
                          paddingVertical: 3,
                          borderRadius: 6,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 10.5,
                            fontWeight: "800",
                            color: colors.primary,
                          }}
                        >
                          {log.action.toUpperCase()}
                        </Text>
                      </View>
                      <Text style={{ fontSize: 11, color: colors.textLight }}>
                        {new Date(log.created_at).toLocaleString("id-ID", {
                          day: "2-digit",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </Text>
                    </View>

                    <Text
                      style={{
                        fontSize: 13.5,
                        fontWeight: "600",
                        color: colors.text,
                        marginTop: 8,
                      }}
                    >
                      {log.description}
                    </Text>

                    <View
                      style={{
                        flexDirection: "row",
                        flexWrap: "wrap",
                        gap: 8,
                        marginTop: 6,
                        alignItems: "center",
                      }}
                    >
                      <Text
                        style={{ fontSize: 11.5, color: colors.textSecondary }}
                      >
                        Oleh: {log.actor_email || log.actor_name || "Sistem"}
                      </Text>
                      <View
                        style={{
                          backgroundColor: colors.primarySoft,
                          paddingHorizontal: 7,
                          paddingVertical: 2,
                          borderRadius: 6,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 10.5,
                            color: colors.primary,
                            fontWeight: "700",
                          }}
                        >
                          IP: {log.ip_address || "tidak tercatat"}
                        </Text>
                      </View>
                    </View>

                    {log.old_values || log.new_values ? (
                      <Text
                        style={{
                          fontSize: 11,
                          color: colors.textSecondary,
                          marginTop: 6,
                          backgroundColor: "#FAF6EE",
                          padding: 6,
                          borderRadius: 6,
                        }}
                      >
                        {log.old_values
                          ? `${JSON.stringify(log.old_values)} → `
                          : ""}
                        {log.new_values ? JSON.stringify(log.new_values) : ""}
                      </Text>
                    ) : null}

                    <View
                      style={{
                        marginTop: 10,
                        paddingTop: 8,
                        borderTopWidth: 1,
                        borderTopColor: colors.border,
                        alignItems: "flex-end",
                      }}
                    >
                      <Pressable
                        onPress={() => handleDeleteLog(log.id)}
                        disabled={isBusy}
                        style={{
                          paddingHorizontal: 12,
                          paddingVertical: 5,
                          borderRadius: 999,
                          backgroundColor: colors.dangerBg,
                          borderWidth: 1,
                          borderColor: "#F5C2C2",
                        }}
                      >
                        <Text
                          style={{
                            color: colors.dangerText,
                            fontSize: 11.5,
                            fontWeight: "700",
                          }}
                        >
                          Hapus Log
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                ))
              )}
            </View>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
