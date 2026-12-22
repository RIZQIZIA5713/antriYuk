import { useCallback, useMemo, useRef, useState } from "react";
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
import { useFocusEffect, useRouter } from "expo-router";
import { colors, commonStyles, desktopStyles } from "../../styles/theme";
import { useDesktopLayout } from "../../hooks/useDesktopLayout";
import { useAuth } from "../../context/AuthContext";
import { deleteOwnQueueTicket, fetchQueues } from "../../services/antriyukApi";
import type { Queue } from "../../data/queues";

export default function QueuesScreen() {
  const { desktop } = useDesktopLayout();
  const router = useRouter();
  const { userId } = useAuth();
  const [activeTab, setActiveTab] = useState<"Aktif" | "Selesai">("Aktif");
  const [allQueues, setAllQueues] = useState<Queue[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reload, setReload] = useState(0);
  const deleteLock = useRef(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  useFocusEffect(
    useCallback(() => {
      // Ulangi pemuatan saat pengguna menekan Coba Lagi.
      void reload;
      let active = true;
      setLoading(true);
      setLoadError("");
      fetchQueues(userId)
        .then((data) => {
          if (active) setAllQueues(data);
        })
        .catch((error: unknown) => {
          if (active) {
            setAllQueues([]);
            setLoadError(error instanceof Error ? error.message : "Gagal memuat antrean.");
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    }, [userId, reload]),
  );

  const items = useMemo(() => {
    if (activeTab === "Aktif") {
      return allQueues.filter(
        (q) => q.status === "Menunggu" || q.status === "Dipanggil",
      );
    }
    return allQueues.filter(
      (q) => q.status === "Selesai" || q.status === "Dibatalkan",
    );
  }, [activeTab, allQueues]);

  const executeDelete = async (item: Queue) => {
    if (deleteLock.current || !userId) return;
    deleteLock.current = true;
    setDeletingId(item.id);
    try {
      await deleteOwnQueueTicket(item.id, userId);
      setAllQueues((prev) => prev.filter((q) => q.id !== item.id));
    } catch (err: any) {
      const msg = err?.message || "Gagal menghapus antrean.";
      if (Platform.OS === "web") {
        window.alert(msg);
      } else {
        Alert.alert("Gagal Hapus", msg);
      }
    } finally {
      deleteLock.current = false;
      setDeletingId(null);
    }
  };

  const handleDelete = (item: Queue) => {
    if (deletingId !== null) return;
    const msg = `Hapus permanen tiket ${item.number} (${item.placeName})?`;
    if (Platform.OS === "web") {
      if (window.confirm(msg)) void executeDelete(item);
      return;
    }
    Alert.alert("Hapus Antrean", msg, [
      { text: "Batal", style: "cancel" },
      {
        text: "Hapus",
        style: "destructive",
        onPress: () => void executeDelete(item),
      },
    ]);
  };

  return (
    <SafeAreaView style={commonStyles.screen} edges={["top"]}>
      <StatusBar barStyle="dark-content" />
      <ScrollView contentContainerStyle={[commonStyles.container, desktop && desktopStyles.content, { paddingBottom: 28 }]}>
        {/* Header */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 12,
            marginBottom: 14,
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
          <Text style={[{ fontSize: 19, fontWeight: "800", color: colors.text }, desktop && desktopStyles.heading]}>
            Antrean Saya
          </Text>
        </View>

        {/* Tab Aktif / Selesai */}
        <View
          style={{
            flexDirection: "row",
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
            marginBottom: 16,
          }}
        >
          {(["Aktif", "Selesai"] as const).map((tab) => {
            const selected = activeTab === tab;
            return (
              <Pressable
                key={tab}
                onPress={() => setActiveTab(tab)}
                style={{
                  flex: 1,
                  paddingVertical: 11,
                  alignItems: "center",
                  borderBottomWidth: 2,
                  borderBottomColor: selected ? colors.primary : "transparent",
                }}
              >
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: "700",
                    color: selected ? colors.text : colors.textLight,
                  }}
                >
                  {tab}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Daftar Antrean */}
        {loading ? (
          <View style={[commonStyles.card, { alignItems: "center", paddingVertical: 28 }]}>
            <Text style={commonStyles.cardText}>Memuat data antrean...</Text>
          </View>
        ) : loadError ? (
          <View style={[commonStyles.card, { gap: 12 }]}>
            <Text style={{ color: colors.dangerText }}>{loadError}</Text>
            <Pressable
              style={commonStyles.secondaryButton}
              onPress={() => setReload((prev) => prev + 1)}
            >
              <Text style={commonStyles.secondaryButtonText}>Coba Lagi</Text>
            </Pressable>
          </View>
        ) : items.length === 0 ? (
          <View style={[commonStyles.card, { alignItems: "center", paddingVertical: 30 }]}>
            <Text style={{ fontSize: 15.5, fontWeight: "700", color: colors.text }}>
              {activeTab === "Aktif"
                ? "Belum ada antrean aktif"
                : "Belum ada antrean selesai"}
            </Text>
            <Text
              style={[
                commonStyles.cardText,
                { marginTop: 6, textAlign: "center", maxWidth: 280 },
              ]}
            >
              {activeTab === "Aktif"
                ? "Kamu belum mengambil antrean apa pun. Pilih tempat layanan di Beranda untuk mulai mengantre."
                : "Tiket yang sudah selesai atau dibatalkan akan tampil di sini."}
            </Text>
            {activeTab === "Aktif" ? (
              <Pressable
                style={[commonStyles.button, { marginTop: 16, paddingVertical: 11 }]}
                onPress={() => router.push("/(tabs)/home")}
              >
                <Text style={commonStyles.buttonText}>Cari Layanan</Text>
              </Pressable>
            ) : null}
          </View>
        ) : (
          <View style={[{ gap: 14 }, desktop && desktopStyles.grid]}>
            {items.map((item) => {
              const isDanger = item.status === "Dibatalkan";
              const isFinished = item.status === "Selesai" || isDanger;

              return (
                <View key={item.id} style={[commonStyles.card, desktop && desktopStyles.half]}>
                  <Pressable
                    onPress={() =>
                      router.push({
                        pathname: "/ticket",
                        params: {
                          queueId: String(item.id),
                          id: String(item.placeId),
                          placeName: item.placeName,
                          serviceName: item.serviceName,
                          ticketNumber: item.number,
                          position: String(item.position),
                          estimatedMinutes: String(item.estimatedTime),
                          status: item.status,
                          currentServingNumber: item.currentServingNumber,
                        },
                      })
                    }
                  >
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                      <View
                        style={{
                          width: 42,
                          height: 42,
                          borderRadius: 21,
                          backgroundColor: colors.accentCream,
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <Text style={{ fontWeight: "800", color: colors.primary }}>
                          {item.placeName.charAt(0)}
                        </Text>
                      </View>

                      <View style={{ flex: 1 }}>
                        <Text style={[commonStyles.cardTitle, { fontSize: 15 }]}>
                          {item.placeName}
                        </Text>
                        <Text style={{ fontSize: 12.5, color: colors.textSecondary }}>
                          {item.serviceName}
                        </Text>
                      </View>
                    </View>

                    <View
                      style={{
                        marginTop: 12,
                        backgroundColor: "#FDF7E2",
                        borderRadius: 12,
                        paddingHorizontal: 14,
                        paddingVertical: 12,
                        flexDirection: "row",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 22,
                          fontWeight: "800",
                          color: colors.text,
                          letterSpacing: 0.6,
                        }}
                      >
                        {item.number}
                      </Text>

                      <View
                        style={{
                          backgroundColor: isDanger
                            ? colors.dangerBg
                            : colors.successBg,
                          paddingHorizontal: 10,
                          paddingVertical: 4,
                          borderRadius: 999,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 11.5,
                            fontWeight: "700",
                            color: isDanger
                              ? colors.dangerText
                              : colors.successText,
                          }}
                        >
                          {item.status}
                        </Text>
                      </View>
                    </View>

                    <View
                      style={{
                        marginTop: 10,
                        flexDirection: "row",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                        {isFinished
                          ? item.status === "Dibatalkan"
                            ? "Antrean dibatalkan"
                            : "Selesai dilayani"
                          : `Posisi: ${item.position} • Estimasi: ± ${item.estimatedTime} menit`}
                      </Text>
                      <Text style={{ fontSize: 11.5, color: colors.textLight }}>
                        {item.createdAt}
                      </Text>
                    </View>
                  </Pressable>

                  {isFinished ? (
                    <View
                      style={{
                        marginTop: 12,
                        paddingTop: 12,
                        borderTopWidth: 1,
                        borderTopColor: colors.border,
                        flexDirection: "row",
                        justifyContent: "flex-end",
                      }}
                    >
                      <Pressable
                        onPress={() => handleDelete(item)}
                        disabled={deletingId !== null}
                        style={({ pressed }) => ({
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 6,
                          paddingHorizontal: 14,
                          paddingVertical: 7,
                          borderRadius: 999,
                          backgroundColor: pressed ? "#FBD5D5" : colors.dangerBg,
                          borderWidth: 1,
                          borderColor: "#F5C2C2",
                          opacity: deletingId === item.id ? 0.6 : 1,
                        })}
                      >
                        <Text style={{ fontSize: 12 }}>🗑</Text>
                        <Text
                          style={{
                            color: colors.dangerText,
                            fontSize: 12.5,
                            fontWeight: "700",
                          }}
                        >
                          {deletingId === item.id ? "Menghapus..." : "Hapus"}
                        </Text>
                      </Pressable>
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
