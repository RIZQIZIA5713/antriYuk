import { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StatusBar,
  Alert,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { colors, commonStyles, desktopStyles } from "../styles/theme";
import { useDesktopLayout } from "../hooks/useDesktopLayout";
import {
  cancelQueueTicket,
  deleteOwnQueueTicket,
  fetchQueueById,
} from "../services/antriyukApi";
import { useAuth } from "../context/AuthContext";
import type { Queue, QueueStatus } from "../data/queues";

export default function TicketScreen() {
  const { desktop } = useDesktopLayout();
  const router = useRouter();
  const { userId } = useAuth();
  const params = useLocalSearchParams<{
    queueId?: string | string[];
    id?: string | string[];
    placeName?: string | string[];
    serviceName?: string | string[];
    ticketNumber?: string | string[];
    position?: string | string[];
    estimatedMinutes?: string | string[];
    status?: string | string[];
    currentServingNumber?: string | string[];
  }>();

  const pick = (val?: string | string[]) => (Array.isArray(val) ? val[0] : val);

  const rawQueueId = pick(params.queueId);
  const numericQueueId = Number(rawQueueId);
  const hasRealQueueId = Number.isSafeInteger(numericQueueId) && numericQueueId > 0;

  const [liveQueue, setLiveQueue] = useState<Queue | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (!hasRealQueueId) return;
    let active = true;
    fetchQueueById(numericQueueId, userId).then((data) => {
      if (active) { setLiveQueue(data); setLoaded(true); }
    });
    return () => {
      active = false;
    };
  }, [hasRealQueueId, numericQueueId, userId]);

  const verified = liveQueue?.id === numericQueueId ? liveQueue : null;
  const placeId = String(verified?.placeId ?? "");
  const placeName = verified?.placeName ?? "";
  const serviceName = verified?.serviceName ?? "";
  const ticketNumber = verified?.number ?? "";
  const position = String(verified?.position ?? 0);
  const estimatedMinutes = String(verified?.estimatedTime ?? 0);
  const status: QueueStatus = verified?.status ?? "Menunggu";
  const currentServing = verified?.currentServingNumber ?? "-";

  const isDanger = status === "Dibatalkan";
  const isActive = status === "Menunggu" || status === "Dipanggil";

  const steps = [
    { label: "Diambil", done: true },
    { label: "Menunggu", done: status !== "Dibatalkan" },
    { label: "Dipanggil", done: status === "Dipanggil" || status === "Selesai" },
    { label: "Selesai", done: status === "Selesai" },
  ];

  const notify = (title: string, message: string) => {
    if (Platform.OS === "web") {
      window.alert(`${title}\n\n${message}`);
    } else {
      Alert.alert(title, message);
    }
  };

  const executeCancel = async () => {
    if (!verified) return;
    setProcessing(true);
    try {
      await cancelQueueTicket(numericQueueId, userId);
      setLiveQueue((prev) =>
        prev
          ? { ...prev, status: "Dibatalkan", position: 0, estimatedTime: 0 }
          : null,
      );
      notify("Antrean Dibatalkan", `Tiket ${ticketNumber} berhasil dibatalkan.`);
      router.replace("/(tabs)/queues");
    } catch (err: any) {
      notify("Gagal", err?.message || "Gagal membatalkan antrean.");
    } finally {
      setProcessing(false);
    }
  };

  const handleCancel = () => {
    if (processing) return;
    const msg = `Yakin ingin membatalkan tiket antrean ${ticketNumber}?`;
    if (Platform.OS === "web") {
      if (window.confirm(msg)) void executeCancel();
      return;
    }
    Alert.alert("Batalkan Antrean", msg, [
      { text: "Tidak", style: "cancel" },
      { text: "Ya, Batalkan", style: "destructive", onPress: () => void executeCancel() },
    ]);
  };

  const executeDelete = async () => {
    if (!verified) return;
    setProcessing(true);
    try {
      await deleteOwnQueueTicket(numericQueueId, userId);
      notify("Tiket Dihapus", `Tiket ${ticketNumber} telah dihapus permanen.`);
      router.replace("/(tabs)/history");
    } catch (err: any) {
      notify("Gagal", err?.message || "Gagal menghapus tiket.");
    } finally {
      setProcessing(false);
    }
  };

  const handleDelete = () => {
    if (processing) return;
    const msg = `Hapus permanen tiket ${ticketNumber} dari database?`;
    if (Platform.OS === "web") {
      if (window.confirm(msg)) void executeDelete();
      return;
    }
    Alert.alert("Hapus Tiket", msg, [
      { text: "Batal", style: "cancel" },
      { text: "Hapus", style: "destructive", onPress: () => void executeDelete() },
    ]);
  };

  if (!verified) {
    return (
      <SafeAreaView style={commonStyles.screen} edges={["top"]}>
        <View style={commonStyles.container}>
          <Text style={commonStyles.cardTitle}>
            {hasRealQueueId && !loaded ? "Memuat tiket..." : "Tiket tidak ditemukan atau akses ditolak."}
          </Text>
          <Pressable style={commonStyles.button} onPress={() => router.replace("/(tabs)/queues")}>
            <Text style={commonStyles.buttonText}>Kembali ke Antrean</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={commonStyles.screen} edges={["top"]}>
      <StatusBar barStyle="dark-content" />
      <ScrollView contentContainerStyle={[commonStyles.container, desktop && desktopStyles.focusedContent, { paddingBottom: 32 }]}>
        {/* Header */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 12,
            marginBottom: 18,
          }}
        >
          <Pressable
            onPress={() => router.back()}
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
            <Text style={{ fontSize: 16, fontWeight: "700", color: colors.text }}>
              ←
            </Text>
          </Pressable>
          <Text style={{ fontSize: 19, fontWeight: "800", color: colors.text }}>
            Tiket Antrean
          </Text>
        </View>

        <View style={desktop && desktopStyles.split}>
        <View style={desktop && desktopStyles.column}>
        {/* Kartu Tiket Utama */}
        <View
          style={[
            commonStyles.card,
            { padding: 0, overflow: "hidden", marginBottom: 16 },
          ]}
        >
          {/* Banner Hijau Pine */}
          <View
            style={{
              backgroundColor: colors.primary,
              padding: 16,
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
            }}
          >
            <View
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                backgroundColor: "rgba(255,255,255,0.16)",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={{ color: "#FFFFFF", fontSize: 18, fontWeight: "800" }}>
                {placeName.charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: "#FFFFFF", fontSize: 16, fontWeight: "800" }}>
                {placeName}
              </Text>
              <Text style={{ color: "#DCE6DD", fontSize: 12.5, marginTop: 2 }}>
                {serviceName}
              </Text>
            </View>
          </View>

          {/* Badan Tiket */}
          <View style={{ padding: 20, alignItems: "center" }}>
            <Text style={{ fontSize: 12.5, color: colors.textSecondary }}>
              Nomor Antrean
            </Text>
            <Text
              style={{
                fontSize: 36,
                fontWeight: "800",
                color: colors.text,
                marginTop: 6,
                letterSpacing: 1,
              }}
            >
              {ticketNumber}
            </Text>

            <View
              style={{
                marginTop: 10,
                backgroundColor: isDanger ? colors.dangerBg : colors.successBg,
                paddingHorizontal: 12,
                paddingVertical: 4,
                borderRadius: 999,
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "700",
                  color: isDanger ? colors.dangerText : colors.successText,
                }}
              >
                {status}
              </Text>
            </View>

            {/* 3 Metrik */}
            <View
              style={{
                flexDirection: "row",
                width: "100%",
                justifyContent: "space-between",
                marginTop: 22,
                paddingTop: 16,
                borderTopWidth: 1,
                borderTopColor: colors.border,
              }}
            >
              <View style={{ flex: 1, alignItems: "center" }}>
                <Text style={{ fontSize: 11.5, color: colors.textSecondary }}>
                  Sedang Dilayani
                </Text>
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: "800",
                    color: colors.text,
                    marginTop: 4,
                  }}
                >
                  {currentServing}
                </Text>
              </View>

              <View style={{ flex: 1, alignItems: "center" }}>
                <Text style={{ fontSize: 11.5, color: colors.textSecondary }}>
                  Posisi Antrean
                </Text>
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: "800",
                    color: colors.text,
                    marginTop: 4,
                  }}
                >
                  {position}
                </Text>
              </View>

              <View style={{ flex: 1, alignItems: "center" }}>
                <Text style={{ fontSize: 11.5, color: colors.textSecondary }}>
                  Estimasi Waktu
                </Text>
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: "800",
                    color: colors.text,
                    marginTop: 4,
                  }}
                >
                  ± {estimatedMinutes} menit
                </Text>
              </View>
            </View>

            {/* Stepper Status */}
            <View
              style={{
                flexDirection: "row",
                width: "100%",
                justifyContent: "space-between",
                marginTop: 20,
              }}
            >
              {steps.map((st) => (
                <View key={st.label} style={{ alignItems: "center", gap: 6, flex: 1 }}>
                  <View
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 14,
                      backgroundColor: st.done ? colors.primary : colors.secondary,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: "700",
                        color: st.done ? "#FFFFFF" : colors.textLight,
                      }}
                    >
                      {st.done ? "✓" : "•"}
                    </Text>
                  </View>
                  <Text
                    style={{
                      fontSize: 11,
                      color: st.done ? colors.text : colors.textLight,
                      fontWeight: st.done ? "600" : "400",
                    }}
                  >
                    {st.label}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        </View>
        <View style={desktop && desktopStyles.column}>
        {/* Catatan Lokasi */}
        <View
          style={{
            backgroundColor: "#FDF7E2",
            borderWidth: 1,
            borderColor: "#EFE2B5",
            borderRadius: 12,
            padding: 13,
            marginBottom: 18,
          }}
        >
          <Text style={{ fontSize: 12, color: colors.textSecondary, lineHeight: 18 }}>
            ⓘ Mohon tetap di sekitar lokasi atau pantau status antrean melalui
            halaman ini.
          </Text>
        </View>

        {/* Tombol Aksi */}
        <View style={{ gap: 10 }}>
          {placeId ? (
            <Pressable
              style={commonStyles.secondaryButton}
              onPress={() =>
                router.push({
                  pathname: "/detail",
                  params: { id: placeId },
                })
              }
            >
              <Text style={commonStyles.secondaryButtonText}>
                Lihat Detail Layanan
              </Text>
            </Pressable>
          ) : null}

          {hasRealQueueId && isActive ? (
            <Pressable
              onPress={handleCancel}
              disabled={processing}
              style={{
                backgroundColor: colors.dangerBg,
                borderWidth: 1,
                borderColor: "#F5C2C2",
                borderRadius: 999,
                paddingVertical: 13,
                paddingHorizontal: 18,
                alignItems: "center",
                justifyContent: "center",
                opacity: processing ? 0.6 : 1,
              }}
            >
              <Text
                style={{
                  color: colors.dangerText,
                  fontSize: 14,
                  fontWeight: "700",
                }}
              >
                {processing ? "Memproses..." : "Batalkan Antrean"}
              </Text>
            </Pressable>
          ) : null}

          {hasRealQueueId && !isActive ? (
            <Pressable
              onPress={handleDelete}
              disabled={processing}
              style={{
                backgroundColor: colors.dangerBg,
                borderWidth: 1,
                borderColor: "#F5C2C2",
                borderRadius: 999,
                paddingVertical: 13,
                paddingHorizontal: 18,
                flexDirection: "row",
                gap: 6,
                alignItems: "center",
                justifyContent: "center",
                opacity: processing ? 0.6 : 1,
              }}
            >
              <Text style={{ fontSize: 13 }}>🗑</Text>
              <Text
                style={{
                  color: colors.dangerText,
                  fontSize: 14,
                  fontWeight: "700",
                }}
              >
                {processing ? "Menghapus..." : "Hapus Tiket Permanen"}
              </Text>
            </Pressable>
          ) : null}
        </View>
        </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
