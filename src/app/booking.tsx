import { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Image,
  StatusBar,
  Alert,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { colors, commonStyles, desktopStyles } from "../styles/theme";
import { useDesktopLayout } from "../hooks/useDesktopLayout";
import type { PlaceItem } from "../data/places";
import { fetchPlaceById, takeQueueTicket } from "../services/antriyukApi";
import { useAuth } from "../context/AuthContext";

type ServiceOption = {
  id: string;
  name: string;
  queueCount: number;
  duration: string;
  minutes: number;
};

type RawService = {
  id?: string | number;
  name: string;
  queueCount?: number;
  queue?: number;
  duration?: number | string;
  estimatedMinutes?: number;
};

type ExtendedPlace = Omit<PlaceItem, "services"> & {
  services?: RawService[];
};

function showAlert(title: string, message: string, onConfirm?: () => void) {
  if (Platform.OS === "web") {
    window.alert(`${title}\n\n${message}`);
    onConfirm?.();
    return;
  }
  Alert.alert(title, message, [{ text: "OK", onPress: () => onConfirm?.() }]);
}

export default function BookingScreen() {
  const { desktop } = useDesktopLayout();
  const router = useRouter();
  const { userId } = useAuth();
  const params = useLocalSearchParams<{
    id?: string | string[];
    service?: string | string[];
  }>();

  const rawId = Array.isArray(params.id) ? params.id[0] : params.id;
  const rawService = Array.isArray(params.service)
    ? params.service[0]
    : params.service;

  const [place, setPlace] = useState<ExtendedPlace | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    fetchPlaceById(rawId)
      .then((data) => {
        if (active) {
          setPlace(data);
          setLoaded(true);
          setLoadError("");
        }
      })
      .catch(() => {
        if (active) {
          setPlace(null);
          setLoaded(true);
          setLoadError("Gagal memuat layanan.");
        }
      });
    return () => {
      active = false;
    };
  }, [rawId]);

  const serviceOptions = useMemo<ServiceOption[]>(() => {
    if (place?.services && place.services.length > 0) {
      return place.services.map((s) => {
        const parsedMins =
          typeof s.estimatedMinutes === "number"
            ? s.estimatedMinutes
            : typeof s.duration === "number"
              ? s.duration
              : Number.parseInt(String(s.duration ?? ""), 10) || 15;
        const durationLabel =
          typeof s.duration === "string" && s.duration.trim().length > 0
            ? s.duration
            : `± ${parsedMins} menit`;

        return {
          id: String(s.id ?? s.name.toLowerCase().replace(/\s+/g, "-")),
          name: s.name,
          queueCount: s.queueCount ?? s.queue ?? 0,
          duration: durationLabel,
          minutes: parsedMins,
        };
      });
    }
    return [];
  }, [place]);

  const [selectedServiceName, setSelectedServiceName] = useState<string>(
    rawService || "",
  );

  const activeService =
    serviceOptions.find((s) => s.name === selectedServiceName) ||
    serviceOptions[0];

  const yourPosition = (activeService?.queueCount ?? 0) + 1;
  const totalMinutes =
    (activeService?.minutes ?? 15) * Math.max(0, yourPosition - 1);

  const handleConfirmBooking = async () => {
    if (!place || !place.isOpen || !activeService || submitting) return;

    if (!userId) {
      showAlert(
        "Belum Login",
        "Silakan masuk menggunakan akun Supabase (Email atau Google) terlebih dahulu agar antrean tersimpan ke akunmu.",
      );
      return;
    }

    setSubmitting(true);
    try {
      const created = await takeQueueTicket({
        userId,
        placeId: String(place.id),
        serviceId: activeService.id,
      });

      showAlert(
        "Antrean Berhasil Diambil",
        `Nomor antrean ${created.number} untuk ${created.serviceName} di ${created.placeName} sudah tersimpan.`,
        () => {
          router.replace({
            pathname: "/ticket",
            params: {
              queueId: String(created.id),
              id: String(created.placeId),
              placeName: created.placeName,
              serviceName: created.serviceName,
              ticketNumber: created.number,
              position: String(created.position),
              estimatedMinutes: String(created.estimatedTime),
              status: created.status,
              currentServingNumber: created.currentServingNumber,
            },
          });
        },
      );
    } catch (err: any) {
      showAlert(
        "Gagal Mengambil Antrean",
        err?.message || "Terjadi kesalahan saat menyimpan tiket ke Supabase.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!place) {
    return (
      <SafeAreaView style={commonStyles.screen} edges={["top"]}>
        <View
          style={[
            commonStyles.container,
            { flex: 1, justifyContent: "center" },
          ]}
        >
          <View style={commonStyles.card}>
            <Text style={commonStyles.cardTitle}>
              {!loaded
                ? "Memuat layanan..."
                : loadError || "Data tempat tidak ditemukan"}
            </Text>
            <Pressable
              style={[commonStyles.button, { marginTop: 14 }]}
              onPress={() => router.back()}
            >
              <Text style={commonStyles.buttonText}>Kembali</Text>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={commonStyles.screen} edges={["top"]}>
      <StatusBar barStyle="dark-content" />
      <ScrollView
        contentContainerStyle={[commonStyles.container, desktop && desktopStyles.focusedContent, { paddingBottom: 32 }]}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 12,
            marginBottom: 16,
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
            <Text
              style={{ fontSize: 16, fontWeight: "700", color: colors.text }}
            >
              ←
            </Text>
          </Pressable>
          <Text style={{ fontSize: 19, fontWeight: "800", color: colors.text }}>
            Ambil Antrean
          </Text>
        </View>

        <View
          style={[
            commonStyles.card,
            {
              padding: 12,
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
              marginBottom: 20,
            },
          ]}
        >
          <Image
            key={`booking-thumb-${String(place.id)}`}
            source={{ uri: place.imageUrl || place.image }}
            style={{
              width: 64,
              height: 54,
              borderRadius: 10,
              backgroundColor: colors.secondary,
            }}
            resizeMode="cover"
          />
          <View style={{ flex: 1 }}>
            <Text style={[commonStyles.cardTitle, { fontSize: 15 }]}>
              {place.name}
            </Text>
            <Text
              style={[commonStyles.cardText, { fontSize: 12.5, marginTop: 2 }]}
            >
              {activeService?.name}
            </Text>
          </View>
        </View>

        <View style={desktop && desktopStyles.split}>
        <View style={desktop && desktopStyles.column}>
        <Text style={[commonStyles.cardTitle, { marginBottom: 10 }]}>
          Pilih Layanan
        </Text>
        <View style={{ gap: 10, marginBottom: 20 }}>
          {serviceOptions.map((item) => {
            const selected = item.name === activeService?.name;
            return (
              <Pressable
                key={item.id}
                onPress={() => setSelectedServiceName(item.name)}
                disabled={submitting}
                style={{
                  backgroundColor: selected
                    ? colors.accentCream
                    : colors.surface,
                  borderWidth: selected ? 1.5 : 1,
                  borderColor: selected ? colors.primary : colors.border,
                  borderRadius: 14,
                  padding: 13,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 10,
                }}
              >
                <View
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 19,
                    backgroundColor: colors.secondary,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Text style={{ fontWeight: "800", color: colors.primary }}>
                    {item.name.charAt(0)}
                  </Text>
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={[commonStyles.cardTitle, { fontSize: 14.5 }]}>
                    {item.name}
                  </Text>
                  <Text
                    style={{
                      fontSize: 12,
                      color: colors.textSecondary,
                      marginTop: 2,
                    }}
                  >
                    {item.queueCount} antrean • {item.duration}
                  </Text>
                </View>

                <View
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: 11,
                    backgroundColor: selected ? colors.primary : "transparent",
                    borderWidth: selected ? 0 : 1.5,
                    borderColor: colors.borderStrong,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {selected ? (
                    <Text
                      style={{
                        color: "#FFFFFF",
                        fontSize: 12,
                        fontWeight: "800",
                      }}
                    >
                      ✓
                    </Text>
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </View>

        <Text style={[commonStyles.cardTitle, { marginBottom: 10 }]}>
          Detail Layanan
        </Text>
        <View
          style={[
            commonStyles.card,
            {
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 20,
            },
          ]}
        >
          <View style={{ flex: 1, alignItems: "center" }}>
            <Text style={{ fontSize: 11.5, color: colors.textSecondary }}>
              Estimasi Waktu
            </Text>
            <Text
              style={{
                fontSize: 13.5,
                fontWeight: "800",
                color: colors.text,
                marginTop: 4,
              }}
            >
              ± {totalMinutes} menit
            </Text>
          </View>

          <View style={{ flex: 1, alignItems: "center" }}>
            <Text style={{ fontSize: 11.5, color: colors.textSecondary }}>
              Antrean Saat Ini
            </Text>
            <Text
              style={{
                fontSize: 13.5,
                fontWeight: "800",
                color: colors.text,
                marginTop: 4,
              }}
            >
              {activeService?.queueCount ?? 0} orang
            </Text>
          </View>

          <View style={{ flex: 1, alignItems: "center" }}>
            <Text style={{ fontSize: 11.5, color: colors.textSecondary }}>
              Posisi Anda
            </Text>
            <Text
              style={{
                fontSize: 13.5,
                fontWeight: "800",
                color: colors.text,
                marginTop: 4,
              }}
            >
              {yourPosition}
            </Text>
          </View>
        </View>

        </View>
        <View style={desktop && desktopStyles.column}>
        <Text style={[commonStyles.cardTitle, { marginBottom: 10 }]}>
          Ringkasan
        </Text>
        <View style={[commonStyles.card, { marginBottom: 14, gap: 10 }]}>
          <View
            style={{ flexDirection: "row", justifyContent: "space-between" }}
          >
            <Text style={commonStyles.cardText}>Tempat</Text>
            <Text style={{ fontWeight: "700", color: colors.text }}>
              {place.name}
            </Text>
          </View>
          <View
            style={{ flexDirection: "row", justifyContent: "space-between" }}
          >
            <Text style={commonStyles.cardText}>Layanan</Text>
            <Text style={{ fontWeight: "700", color: colors.text }}>
              {activeService?.name}
            </Text>
          </View>
          <View
            style={{ flexDirection: "row", justifyContent: "space-between" }}
          >
            <Text style={commonStyles.cardText}>Estimasi Waktu</Text>
            <Text style={{ fontWeight: "700", color: colors.text }}>
              ± {totalMinutes} menit
            </Text>
          </View>
        </View>

        <View
          style={{
            backgroundColor: "#FDF7E2",
            borderWidth: 1,
            borderColor: "#EFE2B5",
            borderRadius: 12,
            padding: 12,
            marginBottom: 18,
          }}
        >
          <Text
            style={{
              fontSize: 12,
              color: colors.textSecondary,
              lineHeight: 17,
            }}
          >
            ⓘ Pastikan data yang Anda pilih sudah benar sebelum mengambil
            antrean.
          </Text>
        </View>

        <Pressable
          style={[commonStyles.button, submitting && { opacity: 0.7 }]}
          onPress={handleConfirmBooking}
          disabled={submitting || !place.isOpen || !activeService}
        >
          <Text style={commonStyles.buttonText}>
            {submitting
              ? "Menyimpan Antrean..."
              : !place.isOpen
                ? "Tempat Sedang Tutup"
                : !activeService
                  ? "Layanan Tidak Tersedia"
                  : "Ambil Antrean"}
          </Text>
        </Pressable>
        </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
