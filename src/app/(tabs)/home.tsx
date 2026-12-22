import { useCallback, useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  Image,
  StatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { colors, commonStyles, desktopStyles } from "../../styles/theme";
import { useDesktopLayout } from "../../hooks/useDesktopLayout";
import type { PlaceItem } from "../../data/places";

import { fetchPlacesWithServices } from "../../services/antriyukApi";

type ExtendedPlaceItem = PlaceItem & {
  rating?: string | number;
  distance?: string;
};

const CATEGORY_CARDS = [
  { label: "Kesehatan", match: "Kesehatan", icon: "+" },
  { label: "Kecantikan", match: "Kecantikan", icon: "✂" },
  { label: "Otomotif", match: "Otomotif", icon: "⚙" },
  { label: "Lainnya", match: "Semua", icon: "•••" },
];

export default function HomeScreen() {
  const { desktop, wide } = useDesktopLayout();
  const router = useRouter();
  const [selectedCategory, setSelectedCategory] = useState<string>("Semua");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [places, setPlaces] = useState<PlaceItem[]>([]);
  const [loadError, setLoadError] = useState("");
  const [loaded, setLoaded] = useState(false);
  useFocusEffect(useCallback(() => {
    let active = true;
    fetchPlacesWithServices().then((rows) => {
      if (active) { setPlaces(rows); setLoadError(""); setLoaded(true); }
    }).catch(() => {
      if (active) { setPlaces([]); setLoadError("Gagal memuat tempat pelayanan. Coba kembali."); setLoaded(true); }
    });
    return () => { active = false; };
  }, []));

  const filteredPlaces = useMemo(() => {
    return (places as ExtendedPlaceItem[]).filter((place) => {
      const matchCategory =
        selectedCategory === "Semua" ||
        place.category.toLowerCase().includes(selectedCategory.toLowerCase());

      const q = searchQuery.trim().toLowerCase();
      const matchQuery =
        !q ||
        place.name.toLowerCase().includes(q) ||
        place.category.toLowerCase().includes(q) ||
        place.address.toLowerCase().includes(q);

      return matchCategory && matchQuery;
    });
  }, [places, selectedCategory, searchQuery]);

  const handleOpenPlace = (place: ExtendedPlaceItem) => {
    router.push({
      pathname: "/detail",
      params: { id: String(place.id) },
    });
  };

  return (
    <SafeAreaView style={commonStyles.screen} edges={["top"]}>
      <StatusBar barStyle="dark-content" />
      <ScrollView
        contentContainerStyle={[commonStyles.container, desktop && desktopStyles.content, { paddingBottom: 28 }]}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 14,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <View
              style={{
                width: 34,
                height: 34,
                borderRadius: 9,
                backgroundColor: colors.primary,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text
                style={{ color: "#FFFFFF", fontSize: 16, fontWeight: "800" }}
              >
                A
              </Text>
            </View>
            <Text
              style={{ fontSize: 19, fontWeight: "800", color: colors.text }}
            >
              AntriYuk
            </Text>
          </View>

          <Pressable
            onPress={() => router.push("/(tabs)/queues")}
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
            <Text style={{ fontSize: 16, lineHeight: 18, color: colors.text }}>
              🔔
            </Text>
          </Pressable>
        </View>

        {/* Search Input */}
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Cari tempat pelayanan..."
          placeholderTextColor={colors.textLight}
          style={[commonStyles.input, { marginBottom: 14 }]}
        />

        {/* Hero Banner */}
        <View
          style={{
            backgroundColor: colors.primary,
            borderRadius: 18,
            padding: desktop ? 28 : 16,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            marginBottom: 20,
          }}
        >
          <View style={{ flex: 1 }}>
            <Text
              style={{
                color: "#FFFFFF",
                fontSize: desktop ? 26 : 16,
                fontWeight: "800",
                lineHeight: desktop ? 34 : 22,
              }}
            >
              Antrean lebih mudah{desktop ? " " : "\n"}di genggamanmu!
            </Text>
            <Text
              style={{
                color: "#D8E4D9",
                fontSize: 12,
                lineHeight: 17,
                marginTop: 6,
              }}
            >
              Pilih layanan, ambil antrean, dan pantau status antrean.
            </Text>
          </View>

          <View
            style={{
              width: 52,
              height: 52,
              borderRadius: 14,
              backgroundColor: "rgba(255,255,255,0.14)",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ color: "#FFFFFF", fontSize: 22, lineHeight: 26 }}>
              🎟
            </Text>
          </View>
        </View>

        {/* Kategori Layanan */}
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 12,
          }}
        >
          <Text style={commonStyles.cardTitle}>Kategori Layanan</Text>
          <Pressable
            onPress={() => {
              setSelectedCategory("Semua");
              setSearchQuery("");
            }}
          >
            <Text
              style={{
                fontSize: 12.5,
                fontWeight: "600",
                color: colors.textSecondary,
              }}
            >
              Lihat Semua
            </Text>
          </Pressable>
        </View>

        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            gap: 10,
            marginBottom: 22,
          }}
        >
          {CATEGORY_CARDS.map((item) => {
            const active = selectedCategory === item.match;
            return (
              <Pressable
                key={item.label}
                onPress={() => setSelectedCategory(item.match)}
                style={{ flex: 1, alignItems: "center", gap: 7 }}
              >
                <View
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 14,
                    backgroundColor: active
                      ? colors.primary
                      : colors.accentCream,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Text
                    style={{
                      fontSize: 15,
                      lineHeight: 18,
                      fontWeight: "800",
                      color: active ? "#FFFFFF" : colors.primary,
                      textAlign: "center",
                      includeFontPadding: false,
                    }}
                  >
                    {item.icon}
                  </Text>
                </View>

                <Text
                  numberOfLines={1}
                  style={{
                    fontSize: 11.5,
                    lineHeight: 15,
                    fontWeight: active ? "700" : "500",
                    color: active ? colors.primary : colors.textSecondary,
                    textAlign: "center",
                  }}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Tempat Pelayanan */}
        <Text style={[commonStyles.cardTitle, { marginBottom: 12 }]}>
          Tempat Pelayanan
        </Text>

        <View style={[{ gap: 12 }, desktop && desktopStyles.grid]}>
          {!loaded ? <Text>Memuat tempat pelayanan...</Text> : loadError ? <Text>{loadError}</Text> : filteredPlaces.length === 0 ? <Text>Tempat pelayanan tidak ditemukan.</Text> : null}
          {filteredPlaces.map((place, idx) => (
            <Pressable
              key={`${String(place.id)}-${idx}`}
              onPress={() => handleOpenPlace(place)}
              style={[
                commonStyles.card,
                {
                  padding: 12,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 12,
                },
                desktop && (wide ? desktopStyles.third : desktopStyles.half),
                desktop && { flexDirection: "column", alignItems: "stretch", padding: 14 },
              ]}
            >
              <Image
                key={`home-thumb-${String(place.id)}`}
                source={{ uri: place.imageUrl || place.image }}
                style={{
                  width: desktop ? "100%" : 72,
                  height: desktop ? 150 : 72,
                  borderRadius: 12,
                  backgroundColor: colors.secondary,
                }}
                resizeMode="cover"
              />

              <View style={{ flex: 1, minWidth: 0 }}>
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 8,
                  }}
                >
                  <Text
                    numberOfLines={1}
                    style={[commonStyles.cardTitle, { fontSize: 15, flex: 1 }]}
                  >
                    {place.name}
                  </Text>
                  <View
                    style={{
                      backgroundColor: colors.successBg,
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                      borderRadius: 999,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: "700",
                        color: colors.successText,
                      }}
                    >
                      {place.isOpen ? "Buka" : "Tutup"}
                    </Text>
                  </View>
                </View>

                <Text
                  numberOfLines={1}
                  style={{
                    fontSize: 12,
                    color: colors.textSecondary,
                    marginTop: 3,
                  }}
                >
                  {place.services.length}{" "}
                  layanan
                </Text>

                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginTop: 4,
                  }}
                >
                  <Text
                    numberOfLines={1}
                    style={{
                      fontSize: 11.5,
                      color: colors.textLight,
                      flex: 1,
                    }}
                  >
                    {place.address}
                  </Text>
                  {!desktop && <Text
                    style={{
                      fontSize: 11.5,
                      color: colors.textLight,
                      marginLeft: 6,
                    }}
                  >
                    {place.address}
                  </Text>}
                </View>
              </View>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
