import { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Image,
  StatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { colors, commonStyles, desktopStyles } from "../styles/theme";
import { useDesktopLayout } from "../hooks/useDesktopLayout";
import type { PlaceItem } from "../data/places";
import { fetchPlaceById } from "../services/antriyukApi";

type ExtendedPlace = PlaceItem & { rating?: string | number; reviewsCount?: number; queueCount?: number };

export default function DetailScreen() {
  const { desktop } = useDesktopLayout();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const rawId = Array.isArray(params.id) ? params.id[0] : params.id;

  const [activeTab, setActiveTab] = useState<"layanan" | "informasi">("layanan");
  const [isFavorite, setIsFavorite] = useState(false);

  const [place, setPlace] = useState<ExtendedPlace | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState("");
  useEffect(() => {
    let active = true;
    fetchPlaceById(rawId).then((row) => {
      if (active) { setPlace(row); setLoaded(true); setLoadError(""); }
    }).catch(() => {
      if (active) { setPlace(null); setLoaded(true); setLoadError("Gagal memuat tempat pelayanan."); }
    });
    return () => { active = false; };
  }, [rawId]);
  const serviceList = place?.services ?? [];

  const handleSelectService = (serviceName: string) => {
    if (!place || !place.isOpen) return;
    router.push({
      pathname: "/booking",
      params: {
        id: String(place.id),
        service: serviceName,
      },
    });
  };

  if (!place) {
    return (
      <SafeAreaView style={commonStyles.screen} edges={["top"]}>
        <View style={[commonStyles.container, { flex: 1, justifyContent: "center" }]}>
          <View style={commonStyles.card}>
            <Text style={commonStyles.cardTitle}>{!loaded ? "Memuat tempat..." : loadError || "Tempat tidak ditemukan"}</Text>
            <Text style={[commonStyles.cardText, { marginTop: 6 }]}>
              Data tempat pelayanan belum tersedia atau ID tidak valid.
            </Text>
            <Pressable
              style={[commonStyles.button, { marginTop: 16 }]}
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
      <ScrollView contentContainerStyle={[{ paddingBottom: 32 }, desktop && [commonStyles.container, desktopStyles.focusedContent]]}>
        <View style={desktop && desktopStyles.split}>
        {/* Foto Header + Tombol Aksi */}
        <View style={[{ position: "relative", height: 220, backgroundColor: colors.secondary }, desktop && { flex: 1, height: 420, borderRadius: 20, overflow: "hidden" }]}>
          <Image
            key={`detail-hero-${String(place.id)}`}
            source={{ uri: place.imageUrl || place.image }}
            style={{ width: "100%", height: "100%" }}
            resizeMode="cover"
          />

          <View
            style={{
              position: "absolute",
              top: 14,
              left: 16,
              right: 16,
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <Pressable
              onPress={() => router.back()}
              style={{
                width: 38,
                height: 38,
                borderRadius: 19,
                backgroundColor: colors.surface,
                alignItems: "center",
                justifyContent: "center",
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <Text style={{ fontSize: 17, fontWeight: "700", color: colors.text }}>
                ←
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setIsFavorite((prev) => !prev)}
              style={{
                width: 38,
                height: 38,
                borderRadius: 19,
                backgroundColor: colors.surface,
                alignItems: "center",
                justifyContent: "center",
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <Text style={{ fontSize: 17, color: colors.text }}>
                {isFavorite ? "♥" : "♡"}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Info Utama */}
        <View style={[commonStyles.container, { paddingTop: 16 }, desktop && { flex: 1.25, width: undefined, maxWidth: undefined, paddingHorizontal: 0, paddingTop: 0, alignSelf: "stretch" }]}>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "flex-start",
              gap: 10,
            }}
          >
            <Text
              style={{
                fontSize: 22,
                fontWeight: "800",
                color: colors.text,
                flex: 1,
              }}
            >
              {place.name}
            </Text>

            <View
              style={{
                backgroundColor: colors.successBg,
                paddingHorizontal: 10,
                paddingVertical: 4,
                borderRadius: 999,
              }}
            >
              <Text
                style={{
                  fontSize: 11.5,
                  fontWeight: "700",
                  color: colors.successText,
                }}
              >
                {place.isOpen ? "Buka" : "Tutup"}
              </Text>
            </View>
          </View>

          <Text style={[commonStyles.cardText, { marginTop: 8 }]}>
            {place.services.reduce((sum, svc) => sum + svc.queueCount, 0)} antrean
          </Text>
          <Text style={[commonStyles.cardText, { marginTop: 4 }]}>
            📍 {place.address}
          </Text>
          <Text style={[commonStyles.cardText, { marginTop: 4 }]}>
            🕒 {place.hours ?? "Jam layanan belum tersedia"}
          </Text>

          {/* Tab Layanan / Informasi */}
          <View
            style={{
              flexDirection: "row",
              borderBottomWidth: 1,
              borderBottomColor: colors.border,
              marginTop: 18,
            }}
          >
            <Pressable
              onPress={() => setActiveTab("layanan")}
              style={{
                flex: 1,
                paddingVertical: 12,
                alignItems: "center",
                borderBottomWidth: 2,
                borderBottomColor:
                  activeTab === "layanan" ? colors.primary : "transparent",
              }}
            >
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: "700",
                  color:
                    activeTab === "layanan" ? colors.primary : colors.textLight,
                }}
              >
                Layanan
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setActiveTab("informasi")}
              style={{
                flex: 1,
                paddingVertical: 12,
                alignItems: "center",
                borderBottomWidth: 2,
                borderBottomColor:
                  activeTab === "informasi" ? colors.primary : "transparent",
              }}
            >
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: "700",
                  color:
                    activeTab === "informasi" ? colors.primary : colors.textLight,
                }}
              >
                Informasi
              </Text>
            </Pressable>
          </View>

          {activeTab === "layanan" ? (
            <View style={{ marginTop: 16 }}>
              <Text style={[commonStyles.cardTitle, { marginBottom: 12 }]}>
                Daftar Layanan
              </Text>

              <View style={{ gap: 10 }}>
                {serviceList.map((srv, idx) => (
                  <View
                    key={`${String(srv.id ?? idx)}-${srv.name}`}
                    style={[
                      commonStyles.card,
                      {
                        padding: 14,
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 12,
                      },
                    ]}
                  >
                    <View
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 12,
                        backgroundColor: colors.accentCream,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Text
                        style={{
                          fontWeight: "800",
                          color: colors.primary,
                          fontSize: 14,
                        }}
                      >
                        {idx + 1}
                      </Text>
                    </View>

                    <View style={{ flex: 1 }}>
                      <Text style={[commonStyles.cardTitle, { fontSize: 15 }]}>
                        {srv.name}
                      </Text>
                      <Text
                        style={{
                          fontSize: 12,
                          color: colors.textSecondary,
                          marginTop: 2,
                        }}
                      >
                        {srv.queueCount} antrean • ± {srv.estimatedMinutes} menit
                      </Text>
                    </View>

                    <Pressable
                      onPress={() => handleSelectService(srv.name)}
                      style={{
                        backgroundColor: colors.primary,
                        paddingHorizontal: 14,
                        paddingVertical: 8,
                        borderRadius: 10,
                      }}
                    >
                      <Text
                        style={{
                          color: "#FFFFFF",
                          fontSize: 12.5,
                          fontWeight: "700",
                        }}
                      >
                        Pilih
                      </Text>
                    </Pressable>
                  </View>
                ))}
              </View>
            </View>
          ) : (
            <View style={[commonStyles.card, { marginTop: 16 }]}>
              <Text style={commonStyles.cardTitle}>Tentang Tempat</Text>
              <Text style={[commonStyles.cardText, { marginTop: 8 }]}>
                {place.description ??
                  `${place.name} menyediakan layanan antrean terjadwal agar waktu tunggu lebih efisien. Silakan datang beberapa menit sebelum nomor giliran Anda dipanggil.`}
              </Text>
              <Text style={[commonStyles.cardText, { marginTop: 10 }]}>
                Kategori: {place.category}
              </Text>
            </View>
          )}
        </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}