import { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StatusBar,
  ActivityIndicator,
  Animated,
  Easing,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import Svg, {
  Path,
  Circle,
  Rect,
  Line,
  G,
  Text as SvgText,
} from "react-native-svg";
import { colors, commonStyles, desktopStyles } from "../styles/theme";
import { useDesktopLayout } from "../hooks/useDesktopLayout";
import { useAuth } from "../context/AuthContext";

const ONBOARDING_SLIDES = [
  {
    badge: "Live Queue • A001",
    ticketCode: "A001",
    ticketSub: "Klinik Sehat • 2 antrean lagi",
    progressWidth: 62,
    title: "Antre Tanpa\nMenunggu di Lokasi",
    desc: "Pilih tempat layanan, ambil nomor antrean dari mana saja, dan pantau giliran Anda secara real-time.",
    chip: "⚡ Estimasi waktu akurat",
  },
  {
    badge: "Notifikasi Giliran",
    ticketCode: "B004",
    ticketSub: "Barbershop • Giliran segera tiba",
    progressWidth: 78,
    title: "Pantau Giliran\nDari Genggaman",
    desc: "Dapatkan pembaruan posisi antrean langsung tanpa perlu duduk lama di ruang tunggu.",
    chip: "🔔 Info giliran praktis",
  },
  {
    badge: "Tiket Digital",
    ticketCode: "C009",
    ticketSub: "Bengkel Service • Tiket aktif",
    progressWidth: 46,
    title: "Satu Tiket Digital\nUntuk Semua Layanan",
    desc: "Simpan dan cek nomor antrean aktif hingga riwayat kunjungan Anda dalam satu aplikasi.",
    chip: "🎟 Riwayat tersimpan rapi",
  },
];

export default function WelcomeScreen() {
  const { desktop } = useDesktopLayout();
  const router = useRouter();
  const { isReady, isLoggedIn } = useAuth();

  const [isLaunching, setIsLaunching] = useState(false);
  const [slideIndex, setSlideIndex] = useState(0);

  // Animasi masuk layar
  const [heroOpacity] = useState(() => new Animated.Value(0));
  const [heroTranslateY] = useState(() => new Animated.Value(18));
  const [textOpacity] = useState(() => new Animated.Value(0));
  const [textTranslateY] = useState(() => new Animated.Value(16));

  // Animasi berkelanjutan (floating ilustrasi, tiket, & pulse badge)
  const [sceneFloatAnim] = useState(() => new Animated.Value(0));
  const [ticketFloatAnim] = useState(() => new Animated.Value(0));
  const [pulseAnim] = useState(() => new Animated.Value(1));
  const [btnScale] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (isReady && isLoggedIn) {
      router.replace("/(tabs)/home");
    }
  }, [isReady, isLoggedIn, router]);

  useEffect(() => {
    Animated.stagger(120, [
      Animated.parallel([
        Animated.timing(heroOpacity, {
          toValue: 1,
          duration: 520,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(heroTranslateY, {
          toValue: 0,
          duration: 520,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(textOpacity, {
          toValue: 1,
          duration: 480,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(textTranslateY, {
          toValue: 0,
          duration: 480,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    ]).start();

    const sceneLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(sceneFloatAnim, {
          toValue: -5,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(sceneFloatAnim, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );

    const ticketLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(ticketFloatAnim, {
          toValue: -8,
          duration: 1400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(ticketFloatAnim, {
          toValue: 0,
          duration: 1400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.04,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );

    sceneLoop.start();
    ticketLoop.start();
    pulseLoop.start();

    return () => {
      sceneLoop.stop();
      ticketLoop.stop();
      pulseLoop.stop();
    };
  }, [
    heroOpacity,
    heroTranslateY,
    pulseAnim,
    sceneFloatAnim,
    textOpacity,
    textTranslateY,
    ticketFloatAnim,
  ]);

  const handleSelectSlide = (nextIdx: number) => {
    const normalized =
      (nextIdx + ONBOARDING_SLIDES.length) % ONBOARDING_SLIDES.length;
    setSlideIndex(normalized);
    textOpacity.setValue(0.35);
    textTranslateY.setValue(8);
    Animated.parallel([
      Animated.timing(textOpacity, {
        toValue: 1,
        duration: 260,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(textTranslateY, {
        toValue: 0,
        duration: 260,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handlePressInBtn = () => {
    Animated.spring(btnScale, {
      toValue: 0.97,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOutBtn = () => {
    Animated.spring(btnScale, {
      toValue: 1,
      friction: 4,
      useNativeDriver: true,
    }).start();
  };

  const handleStart = () => {
    if (isLaunching) return;
    setIsLaunching(true);
    setTimeout(() => {
      setIsLaunching(false);
      router.push(isLoggedIn ? "/(tabs)/home" : "/login");
    }, 250);
  };

  const activeSlide = ONBOARDING_SLIDES[slideIndex];

  return (
    <SafeAreaView style={commonStyles.screen} edges={["top"]}>
      <StatusBar barStyle="dark-content" />
      <ScrollView
        contentContainerStyle={[
          commonStyles.container,
          { flexGrow: 1, justifyContent: "space-between", paddingVertical: 18 },
          desktop && [desktopStyles.focusedContent, { maxWidth: 900, justifyContent: "center", paddingVertical: 40 }],
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View>
          {/* Top Brand Bar */}
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 10 }}
            >
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 12,
                  backgroundColor: colors.primary,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text
                  style={{ color: "#FFFFFF", fontSize: 18, fontWeight: "800" }}
                >
                  A
                </Text>
              </View>
              <Text
                style={{
                  fontSize: 20,
                  fontWeight: "800",
                  color: colors.text,
                  letterSpacing: -0.3,
                }}
              >
                AntriYuk
              </Text>
            </View>

            <Pressable
              onPress={() => router.push("/login")}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 999,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: "600",
                  color: colors.textSecondary,
                }}
              >
                Lewati
              </Text>
            </Pressable>
          </View>

          {/* Animated Hero Illustration Card */}
          <Animated.View
            style={{
              marginTop: 20,
              backgroundColor: colors.accentCream,
              borderRadius: 24,
              padding: 12,
              borderWidth: 1,
              borderColor: colors.border,
              opacity: heroOpacity,
              transform: [{ translateY: heroTranslateY }],
            }}
          >
            <View
              style={{
                backgroundColor: "#E4EFE9",
                borderRadius: 18,
                height: desktop ? 320 : 234,
                alignItems: "center",
                justifyContent: "center",
                overflow: "hidden",
                position: "relative",
              }}
            >
              {/* Floating Live Badge */}
              <Animated.View
                style={{
                  position: "absolute",
                  top: 12,
                  left: 12,
                  zIndex: 2,
                  backgroundColor: colors.surface,
                  borderWidth: 1,
                  borderColor: colors.border,
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 999,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 6,
                  transform: [{ scale: pulseAnim }],
                }}
              >
                <View
                  style={{
                    width: 7,
                    height: 7,
                    borderRadius: 4,
                    backgroundColor: "#16A34A",
                  }}
                />
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: "700",
                    color: colors.primary,
                  }}
                >
                  {activeSlide.badge}
                </Text>
              </Animated.View>

              <Svg width={desktop ? 440 : 320} height={desktop ? 266 : 206} viewBox="0 0 340 206">
                {/* Dekorasi lingkaran lembut & lantai */}
                <Circle cx="110" cy="96" r="68" fill="#D5E6DD" opacity="0.7" />
                <Circle cx="262" cy="84" r="54" fill="#F3ECD8" opacity="0.85" />
                <Rect
                  x="22"
                  y="164"
                  width="296"
                  height="8"
                  rx="4"
                  fill="#C4D8CE"
                />

                {/* Karakter & Meja mengambang lembut */}
                <G>
                  {/* Kursi */}
                  <Rect
                    x="58"
                    y="96"
                    width="6"
                    height="68"
                    rx="3"
                    fill="#3B4D42"
                  />
                  <Rect
                    x="58"
                    y="132"
                    width="42"
                    height="6"
                    rx="3"
                    fill="#263B28"
                  />
                  <Rect
                    x="94"
                    y="138"
                    width="5"
                    height="26"
                    rx="2.5"
                    fill="#3B4D42"
                  />

                  {/* Kepala & Rambut */}
                  <Circle cx="86" cy="76" r="11" fill="#FDBA74" />
                  <Path
                    d="M74 75 C74 62, 85 58, 96 61 C99 65, 96 70, 90 70 C84 70, 79 72, 74 75 Z"
                    fill="#3E2717"
                  />

                  {/* Badan & Tangan memegang HP */}
                  <Path
                    d="M72 91 C72 88, 98 88, 98 91 L103 122 L70 122 Z"
                    fill="#263B28"
                  />
                  <Path d="M94 96 L112 103 L107 110 L92 104 Z" fill="#FDBA74" />
                  <Rect
                    x="110"
                    y="98"
                    width="8"
                    height="14"
                    rx="2"
                    fill="#1E2D24"
                  />

                  {/* Kaki */}
                  <Path
                    d="M73 122 L102 122 L115 138 L115 164 L107 164 L107 142 L95 132 L85 132 L85 164 L76 164 Z"
                    fill="#334155"
                  />

                  {/* Meja Kayu & Cangkir */}
                  <Rect
                    x="122"
                    y="118"
                    width="82"
                    height="7"
                    rx="3.5"
                    fill="#B67B44"
                  />
                  <Rect
                    x="134"
                    y="125"
                    width="7"
                    height="39"
                    rx="3"
                    fill="#8D5828"
                  />
                  <Rect
                    x="185"
                    y="125"
                    width="7"
                    height="39"
                    rx="3"
                    fill="#8D5828"
                  />
                  <Rect
                    x="164"
                    y="106"
                    width="14"
                    height="12"
                    rx="3"
                    fill="#FAF6EE"
                    stroke="#CBD5E1"
                    strokeWidth="1.2"
                  />
                  <Path
                    d="M178 109 H181 V114 H178"
                    fill="none"
                    stroke="#CBD5E1"
                    strokeWidth="1.2"
                  />
                </G>
              </Svg>

              {/* Kartu Tiket Digital dengan Animasi Terpisah */}
              <Animated.View
                style={{
                  position: "absolute",
                  right: 18,
                  bottom: 16,
                  transform: [{ translateY: ticketFloatAnim }],
                }}
              >
                <Svg width={108} height={154} viewBox="0 0 108 154">
                  <Rect
                    x="4"
                    y="4"
                    width="100"
                    height="146"
                    rx="16"
                    fill="#1C2B20"
                  />
                  <Rect
                    x="10"
                    y="12"
                    width="88"
                    height="130"
                    rx="12"
                    fill="#FAF6EE"
                  />
                  <Rect
                    x="10"
                    y="12"
                    width="88"
                    height="26"
                    rx="10"
                    fill={colors.primary}
                  />
                  <SvgText
                    x="54"
                    y="28"
                    fill="#FFFFFF"
                    fontSize="8.5"
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    QUEUE TICKET
                  </SvgText>

                  <SvgText
                    x="54"
                    y="66"
                    fill={colors.text}
                    fontSize="21"
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    {activeSlide.ticketCode}
                  </SvgText>

                  <Circle cx="24" cy="83" r="4" fill="#16A34A" />
                  <SvgText
                    x="33"
                    y="86"
                    fill={colors.textSecondary}
                    fontSize="8"
                    fontWeight="bold"
                  >
                    Giliran Aktif
                  </SvgText>

                  <Line
                    x1="20"
                    y1="98"
                    x2="88"
                    y2="98"
                    stroke="#E2D9C5"
                    strokeWidth="1.5"
                    strokeDasharray="3 3"
                  />

                  {/* Bar progres giliran */}
                  <Rect
                    x="20"
                    y="110"
                    width="68"
                    height="7"
                    rx="3.5"
                    fill="#E6DEC8"
                  />
                  <Rect
                    x="20"
                    y="110"
                    width={activeSlide.progressWidth}
                    height="7"
                    rx="3.5"
                    fill={colors.primary}
                  />
                  <Rect
                    x="24"
                    y="124"
                    width="60"
                    height="5"
                    rx="2.5"
                    fill="#DDD2B8"
                  />
                </Svg>
              </Animated.View>
            </View>
          </Animated.View>

          {/* Interactive Slide Dots */}
          <View
            style={{
              flexDirection: "row",
              justifyContent: "center",
              alignItems: "center",
              gap: 7,
              marginTop: 18,
            }}
          >
            {ONBOARDING_SLIDES.map((slide, idx) => {
              const isActive = idx === slideIndex;
              return (
                <Pressable
                  key={slide.badge}
                  onPress={() => handleSelectSlide(idx)}
                  hitSlop={8}
                  style={{
                    width: isActive ? 24 : 8,
                    height: 8,
                    borderRadius: 999,
                    backgroundColor: isActive
                      ? colors.primary
                      : colors.borderStrong,
                  }}
                />
              );
            })}
          </View>

          {/* Animated Copy & Feature Chip */}
          <Animated.View
            style={{
              opacity: textOpacity,
              transform: [{ translateY: textTranslateY }],
              alignItems: "center",
            }}
          >
            <View
              style={{
                marginTop: 16,
                backgroundColor: colors.primarySoft,
                paddingHorizontal: 12,
                paddingVertical: 5,
                borderRadius: 999,
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "700",
                  color: colors.primary,
                }}
              >
                {activeSlide.chip}
              </Text>
            </View>

            <Text
              style={{
                marginTop: 14,
                fontSize: desktop ? 38 : 28,
                lineHeight: desktop ? 46 : 35,
                fontWeight: "800",
                color: colors.text,
                textAlign: "center",
              }}
            >
              {activeSlide.title}
            </Text>

            <Text
              style={[
                commonStyles.subtitle,
                { marginTop: 10, textAlign: "center", paddingHorizontal: 8 },
              ]}
            >
              {activeSlide.desc}
            </Text>

            <Text
              style={{
                marginTop: 8,
                fontSize: 11.5,
                color: colors.textLight,
              }}
            >
              {activeSlide.ticketSub}
            </Text>
          </Animated.View>
        </View>

        {/* CTA Actions */}
        <View style={[{ marginTop: 22 }, desktop && { width: "100%", maxWidth: 400, alignSelf: "center" }]}>
          <Animated.View style={{ transform: [{ scale: btnScale }] }}>
            <Pressable
              style={[commonStyles.button, { flexDirection: "row", gap: 8 }]}
              onPress={handleStart}
              onPressIn={handlePressInBtn}
              onPressOut={handlePressOutBtn}
              disabled={isLaunching}
            >
              {isLaunching ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : null}
              <Text style={commonStyles.buttonText}>
                {isLaunching ? "Memuat..." : "Mulai Sekarang  →"}
              </Text>
            </Pressable>
          </Animated.View>

          <Pressable
            onPress={() => router.push("/login")}
            style={{ marginTop: 14, alignItems: "center" }}
          >
            <Text style={{ fontSize: 13.5, color: colors.textSecondary }}>
              Sudah punya akun?{" "}
              <Text style={{ fontWeight: "700", color: colors.text }}>
                Masuk
              </Text>
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
