import { useCallback, useMemo, useState } from "react";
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
import type { Queue } from "../../data/queues";
import { deleteOwnQueueTicket, fetchQueues } from "../../services/antriyukApi";
import { useAuth } from "../../context/AuthContext";
import { colors, commonStyles, desktopStyles } from "../../styles/theme";
import { useDesktopLayout } from "../../hooks/useDesktopLayout";
import QueueTicketCard from "../../components/QueueTicketCard";

type HistoryFilter = "Semua" | "Selesai" | "Dibatalkan";

export default function HistoryScreen() {
  const { desktop } = useDesktopLayout();
  const router = useRouter();
  const { userId } = useAuth();
  const [filter, setFilter] = useState<HistoryFilter>("Semua");
  const [items, setItems] = useState<Queue[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setLoading(true);
      fetchQueues(userId)
        .then((data) => {
          if (active) setItems(data);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    }, [userId]),
  );

  const historyItems = useMemo(() => {
    const past = items.filter(
      (q) => q.status === "Selesai" || q.status === "Dibatalkan",
    );
    if (filter === "Semua") return past;
    return past.filter((q) => q.status === filter);
  }, [filter, items]);

  const handleOpenTicket = (item: Queue) => {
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
    });
  };

  const executeDelete = async (item: Queue) => {
    setDeletingId(item.id);
    try {
      await deleteOwnQueueTicket(item.id, userId);
      setItems((prev) => prev.filter((q) => q.id !== item.id));
    } catch (err: any) {
      const msg = err?.message || "Gagal menghapus riwayat antrean.";
      if (Platform.OS === "web") {
        window.alert(msg);
      } else {
        Alert.alert("Gagal Hapus", msg);
      }
    } finally {
      setDeletingId(null);
    }
  };

  const handleDeleteTicket = (item: Queue) => {
    if (deletingId !== null) return;

    const message = `Hapus permanen tiket ${item.number} (${item.placeName}) dari riwayat?`;

    if (Platform.OS === "web") {
      if (window.confirm(message)) {
        void executeDelete(item);
      }
      return;
    }

    Alert.alert("Hapus Riwayat", message, [
      { text: "Batal", style: "cancel" },
      {
        text: "Hapus",
        style: "destructive",
        onPress: () => {
          void executeDelete(item);
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={commonStyles.screen} edges={["top"]}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[commonStyles.container, desktop && desktopStyles.content, { paddingBottom: 28 }]}
      >
        <Text style={[{ fontSize: 21, fontWeight: "800", color: colors.text }, desktop && desktopStyles.heading]}>
          Riwayat Antrean
        </Text>
        <Text style={[commonStyles.subtitle, { marginTop: 4, marginBottom: 14 }]}>
          Catatan tiket layanan yang sudah selesai maupun dibatalkan.
        </Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginBottom: 16 }}
        >
          {(["Semua", "Selesai", "Dibatalkan"] as const).map((tab) => {
            const active = filter === tab;
            return (
              <Pressable
                key={tab}
                onPress={() => setFilter(tab)}
                style={{
                  backgroundColor: active ? colors.primary : colors.surface,
                  borderWidth: 1,
                  borderColor: active ? colors.primary : colors.border,
                  paddingHorizontal: 16,
                  paddingVertical: 8,
                  borderRadius: 999,
                  marginRight: 8,
                }}
              >
                <Text
                  style={{
                    color: active ? "#FFFFFF" : colors.textSecondary,
                    fontSize: 13,
                    fontWeight: active ? "700" : "500",
                  }}
                >
                  {tab}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {loading ? (
          <View style={[commonStyles.card, { alignItems: "center", paddingVertical: 28 }]}>
            <Text style={commonStyles.cardText}>Memuat riwayat antrean...</Text>
          </View>
        ) : historyItems.length === 0 ? (
          <View style={[commonStyles.card, { alignItems: "center", paddingVertical: 30 }]}>
            <Text style={commonStyles.cardTitle}>Belum ada riwayat</Text>
            <Text
              style={[
                commonStyles.cardText,
                { marginTop: 6, textAlign: "center", maxWidth: 280 },
              ]}
            >
              Riwayat antreanmu akan muncul di sini setelah layanan selesai atau
              dibatalkan.
            </Text>
            {filter !== "Semua" ? (
              <Pressable
                style={[commonStyles.secondaryButton, { marginTop: 14 }]}
                onPress={() => setFilter("Semua")}
              >
                <Text style={commonStyles.secondaryButtonText}>
                  Tampilkan Semua Riwayat
                </Text>
              </Pressable>
            ) : null}
          </View>
        ) : (
          <View style={[{ gap: 12 }, desktop && desktopStyles.grid]}>
            {historyItems.map((queue) => (
              <View key={queue.id} style={[{ gap: 6 }, desktop && desktopStyles.half]}>
                <QueueTicketCard
                  queue={queue}
                  onOpenTicket={handleOpenTicket}
                />
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "flex-end",
                    paddingHorizontal: 2,
                  }}
                >
                  <Pressable
                    onPress={() => handleDeleteTicket(queue)}
                    disabled={deletingId === queue.id}
                    style={({ pressed }) => ({
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 6,
                      paddingHorizontal: 14,
                      paddingVertical: 7,
                      borderRadius: 999,
                      borderWidth: 1,
                      borderColor: "#F5C2C2",
                      backgroundColor: pressed ? "#FBD5D5" : colors.dangerBg,
                      opacity: deletingId === queue.id ? 0.6 : 1,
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
                      {deletingId === queue.id ? "Menghapus..." : "Hapus Riwayat"}
                    </Text>
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
