import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useState,
  useRef,
  type ReactNode,
} from "react";
import { Platform } from "react-native";
import type { Session } from "@supabase/supabase-js";
import * as WebBrowser from "expo-web-browser";
import { makeRedirectUri } from "expo-auth-session";
import { isRunningInExpoGo } from "expo";
import { supabase } from "../lib/supabase";

WebBrowser.maybeCompleteAuthSession();

const DEFAULT_AVATAR = "";

export type UserRole = "super_admin" | "admin" | "user";

type AuthResult = {
  error: string | null;
  needsEmailConfirmation?: boolean;
};

type AuthContextType = {
  isReady: boolean;
  isLoggedIn: boolean;
  userId: string | null;
  userEmail: string | null;
  userName: string | null;
  userPhone: string | null;
  userRole: UserRole;
  isSuperAdmin: boolean;
  isAdminOrAbove: boolean;
  avatarUri: string;
  loginWithEmail: (email: string, password: string) => Promise<AuthResult>;
  loginWithGoogle: () => Promise<AuthResult>;
  registerWithEmail: (params: {
    name: string;
    email: string;
    phone?: string;
    password: string;
  }) => Promise<AuthResult>;
  updateProfile: (data: {
    name?: string;
    email?: string;
    phone?: string;
    avatar?: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

let cachedIp: string | null = null;

async function getClientIp(): Promise<string | null> {
  if (cachedIp) return cachedIp;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);
  try {
    const res = await fetch("https://api.ipify.org?format=json", {
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const json = await res.json();
    if (typeof json?.ip === "string") {
      cachedIp = json.ip;
      return cachedIp;
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function writeAudit(params: {
  actorId?: string | null;
  actorName?: string | null;
  actorEmail?: string | null;
  actorRole?: string | null;
  action: string;
  description: string;
}) {
  try {
    const ip = await getClientIp();
    await supabase.from("audit_logs").insert({
      actor_id: params.actorId ?? null,
      actor_name: params.actorName ?? null,
      actor_email: params.actorEmail ?? null,
      actor_role: params.actorRole ?? "user",
      action: params.action,
      target_type: "auth",
      description: params.description,
      ip_address: ip,
    });
  } catch {
    // Abaikan jika gagal agar alur auth tidak terganggu
  }
}

function formatNameFromIdentifier(identifier: string): string {
  const clean = identifier.trim();
  if (!clean) return "Pengguna AntriYuk";

  const prefix = clean.includes("@") ? clean.split("@")[0] : clean;
  const words = prefix
    .replace(/[._-]+/g, " ")
    .replace(/\d+/g, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (words.length === 0) return "Pengguna AntriYuk";

  return words
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

function translateAuthError(
  error: unknown,
  fallback = "Terjadi kesalahan. Silakan coba lagi.",
): string {
  const obj = error && typeof error === "object" ? error : null;
  const code =
    obj && "code" in obj && typeof obj.code === "string" ? obj.code : "";
  const message =
    typeof error === "string"
      ? error
      : obj && "message" in obj && typeof obj.message === "string"
        ? obj.message
        : "";
  const lower = message.toLowerCase();

  if (
    code === "invalid_credentials" ||
    lower.includes("invalid login credentials")
  ) {
    return "Email atau password salah.";
  }
  if (code === "email_not_confirmed" || lower.includes("email not confirmed")) {
    return "Email belum dikonfirmasi. Cek kotak masuk email Anda.";
  }
  if (
    ["user_already_exists", "email_exists"].includes(code) ||
    lower.includes("user already registered")
  ) {
    return "Email ini sudah terdaftar. Silakan masuk menggunakan akun tersebut.";
  }
  if (
    code === "over_email_send_rate_limit" ||
    lower.includes("email rate limit")
  ) {
    return "Batas pengiriman email tercapai. Tunggu beberapa saat sebelum mencoba lagi.";
  }
  if (
    code === "over_request_rate_limit" ||
    lower.includes("rate limit") ||
    lower.includes("too many requests")
  ) {
    return "Terlalu banyak percobaan. Silakan tunggu dan coba lagi.";
  }
  if (
    code === "weak_password" ||
    lower.includes("password should be at least")
  ) {
    return "Password belum memenuhi syarat keamanan.";
  }
  if (
    code === "email_address_invalid" ||
    lower.includes("unable to validate email address") ||
    lower.includes("invalid email")
  ) {
    return "Format email tidak valid.";
  }
  if (
    code === "email_address_not_authorized" ||
    code === "email_address_not_allowed" ||
    lower.includes("email address not authorized")
  ) {
    return "Alamat email tidak diizinkan oleh layanan pengiriman email.";
  }
  if (["signup_disabled", "email_provider_disabled"].includes(code)) {
    return "Pendaftaran menggunakan email sedang tidak tersedia.";
  }
  if (
    code === "provider_disabled" ||
    lower.includes("provider is not enabled") ||
    lower.includes("unsupported provider")
  ) {
    return "Metode login ini belum diaktifkan.";
  }
  if (
    [
      "flow_state_expired",
      "flow_state_not_found",
      "session_not_found",
      "refresh_token_not_found",
    ].includes(code)
  ) {
    return "Sesi autentikasi tidak valid atau kedaluwarsa. Silakan masuk kembali.";
  }
  if (
    code === "access_denied" ||
    lower.includes("access_denied") ||
    lower.includes("access denied")
  ) {
    return "Akses ditolak atau proses login dibatalkan.";
  }
  if (
    lower.includes("network request failed") ||
    lower.includes("failed to fetch") ||
    lower.includes("network error") ||
    lower.includes("timeout")
  ) {
    return "Koneksi bermasalah. Periksa internet Anda dan coba lagi.";
  }
  return fallback;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidPhone(phone: string): boolean {
  return (
    /^\+?\d[\d\s()-]*$/.test(phone) &&
    /^\+?\d{8,15}$/.test(phone.replace(/[\s()-]/g, ""))
  );
}

function isValidAvatar(avatar: string): boolean {
  if (!avatar) return true;
  try {
    const url = new URL(avatar);
    return (
      url.protocol === "https:" &&
      Boolean(url.hostname) &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

function extractParamsFromUrl(url: string): Record<string, string> {
  const params: Record<string, string> = Object.create(null);
  const hashIndex = url.indexOf("#");
  const queryIndex = url.indexOf("?");
  const query =
    queryIndex !== -1 && (hashIndex === -1 || queryIndex < hashIndex)
      ? url.slice(queryIndex + 1, hashIndex === -1 ? undefined : hashIndex)
      : "";
  const hash = hashIndex === -1 ? "" : url.slice(hashIndex + 1);
  for (const part of [query, hash]) {
    if (!part) continue;
    for (const pair of part.split("&")) {
      const separator = pair.indexOf("=");
      if (separator === -1) continue;
      const key = decodeURIComponent(
        pair.slice(0, separator).replace(/\+/g, " "),
      );
      const value = decodeURIComponent(
        pair.slice(separator + 1).replace(/\+/g, " "),
      );
      if (key) params[key] = value;
    }
  }
  return params;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isReady, setIsReady] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userName, setUserName] = useState<string | null>(null);
  const [userPhone, setUserPhone] = useState<string | null>(null);
  const [userRole, setUserRole] = useState<UserRole>("user");
  const [avatarUri, setAvatarUri] = useState<string>(DEFAULT_AVATAR);

  const sessionRevision = useRef(0);
  const currentUserId = useRef<string | null>(null);
  const authBusy = useRef(false);

  const runAuth = async (
    task: () => Promise<AuthResult>,
  ): Promise<AuthResult> => {
    if (authBusy.current)
      return { error: "Proses autentikasi sedang berlangsung." };
    authBusy.current = true;
    try {
      return await task();
    } catch (error) {
      return {
        error: translateAuthError(
          error,
          "Autentikasi gagal. Silakan coba lagi.",
        ),
      };
    } finally {
      authBusy.current = false;
    }
  };
  const isSuperAdmin =
    isLoggedIn && Boolean(userId) && userRole === "super_admin";
  const isAdminOrAbove =
    isLoggedIn &&
    Boolean(userId) &&
    (userRole === "super_admin" || userRole === "admin");

  const applySupabaseSession = useCallback(async (session: Session | null) => {
    const revision = ++sessionRevision.current;
    if (!session?.user) {
      currentUserId.current = null;
      setIsLoggedIn(false);
      setUserId(null);
      setUserEmail(null);
      setUserName(null);
      setUserPhone(null);
      setUserRole("user");
      setAvatarUri(DEFAULT_AVATAR);
      setIsReady(true);
      return;
    }

    const user = session.user;
    const isNewUser = currentUserId.current !== user.id;
    if (isNewUser) {
      setUserRole("user");
      setAvatarUri(DEFAULT_AVATAR);
    }
    currentUserId.current = user.id;
    setIsLoggedIn(true);
    setUserId(user.id);
    setUserEmail(user.email ?? null);

    const meta = user.user_metadata ?? {};
    const metaName =
      typeof meta.name === "string"
        ? meta.name
        : typeof meta.full_name === "string"
          ? meta.full_name
          : undefined;
    const metaPhone = typeof meta.phone === "string" ? meta.phone : undefined;
    const metaAvatar =
      typeof meta.avatar_url === "string"
        ? meta.avatar_url
        : typeof meta.picture === "string"
          ? meta.picture
          : undefined;

    // Jangan timpa profil yang sudah diedit saat token diperbarui.
    if (isNewUser) {
      setUserName(
        metaName || formatNameFromIdentifier(user.email || "Pengguna AntriYuk"),
      );
      setUserPhone(metaPhone || null);
      setAvatarUri(metaAvatar || DEFAULT_AVATAR);
    }

    try {
      const { data: profile, error } = await supabase
        .from("profiles")
        .select("name, email, phone, avatar_url, role")
        .eq("id", user.id)
        .maybeSingle();

      if (revision !== sessionRevision.current) return;
      if (error) {
        setUserRole("user");
        return;
      }
      if (profile) {
        if (profile.name) setUserName(profile.name);
        if (profile.phone !== undefined) setUserPhone(profile.phone);
        // String kosong berarti pengguna memilih inisial, bukan foto bawaan.
        if (typeof profile.avatar_url === "string")
          setAvatarUri(profile.avatar_url);
        else if (isNewUser) setAvatarUri(metaAvatar || DEFAULT_AVATAR);
        if (
          profile.role === "super_admin" ||
          profile.role === "admin" ||
          profile.role === "user"
        ) {
          setUserRole(profile.role);
        } else {
          setUserRole("user");
        }
      } else {
        setUserRole("user");
      }
    } catch {
      if (revision === sessionRevision.current) setUserRole("user");
    } finally {
      if (revision === sessionRevision.current) setIsReady(true);
    }
  }, []);

  useEffect(() => {
    let active = true;

    let pending: ReturnType<typeof setTimeout> | undefined;
    const invalidateSession = () => {
      sessionRevision.current++;
    };
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      if (pending !== undefined) clearTimeout(pending);
      // Invalidate older profile requests when auth changes.
      invalidateSession();
      // Do not await Supabase queries inside the auth callback.
      if (!session) {
        void applySupabaseSession(null);
        return;
      }
      pending = setTimeout(() => {
        if (!active) return;
        void applySupabaseSession(session);
      }, 0);
    });

    return () => {
      active = false;
      if (pending !== undefined) clearTimeout(pending);
      invalidateSession();
      subscription.unsubscribe();
    };
  }, [applySupabaseSession]);

  const loginWithEmail = (
    email: string,
    password: string,
  ): Promise<AuthResult> =>
    runAuth(async () => {
      const cleanEmail = email.trim();
      if (!isValidEmail(cleanEmail))
        return { error: "Masukkan alamat email yang valid." };
      if (!password.trim()) return { error: "Masukkan password." };

      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error)
        return {
          error: translateAuthError(error, "Gagal masuk. Silakan coba lagi."),
        };
      if (!data.session)
        return { error: "Sesi login tidak ditemukan. Silakan coba lagi." };

      await applySupabaseSession(data.session);
      void writeAudit({
        actorId: data.session.user.id,
        actorEmail: data.session.user.email,
        action: "login",
        description: `Login email: ${data.session.user.email}`,
      });
      return { error: null };
    });

  const loginWithGoogle = (): Promise<AuthResult> =>
    runAuth(async () => {
      if (Platform.OS === "web") {
        const redirectTo = window.location.origin;
        const { error } = await supabase.auth.signInWithOAuth({
          provider: "google",
          options: { redirectTo },
        });
        if (error)
          return {
            error: translateAuthError(error, "Gagal memulai login Google."),
          };
        return { error: null };
      }

      const redirectTo = isRunningInExpoGo()
        ? makeRedirectUri({ path: "login" })
        : makeRedirectUri({
            scheme: "antriyuk",
            path: "login",
            native: "antriyuk://login",
          });

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo, skipBrowserRedirect: true },
      });

      if (error || !data?.url) {
        return {
          error: translateAuthError(error, "Gagal memulai login Google."),
        };
      }

      const result = await WebBrowser.openAuthSessionAsync(
        data.url,
        redirectTo,
      );
      if (result.type !== "success" || !result.url) {
        return { error: "Login Google dibatalkan atau tidak selesai." };
      }

      const normalizeBaseUrl = (url: string) =>
        url.split(/[?#]/)[0].replace(/\/+$/, "");

      if (normalizeBaseUrl(result.url) !== normalizeBaseUrl(redirectTo)) {
        return { error: "Alamat kembali login Google tidak valid." };
      }

      const params = extractParamsFromUrl(result.url);
      if (params.error_description || params.error || params.error_code) {
        return {
          error: translateAuthError(
            {
              code: params.error_code || params.error,
              message: params.error_description,
            },
            "Login Google gagal. Periksa konfigurasi OAuth dan coba lagi.",
          ),
        };
      }

      let session: Session | null = null;

      if (params.code) {
        const response = await supabase.auth.exchangeCodeForSession(
          params.code,
        );
        if (response.error) {
          return {
            error: translateAuthError(
              response.error,
              "Gagal menyelesaikan login Google.",
            ),
          };
        }
        session = response.data.session;
      } else if (params.access_token && params.refresh_token) {
        const response = await supabase.auth.setSession({
          access_token: params.access_token,
          refresh_token: params.refresh_token,
        });
        if (response.error) {
          return {
            error: translateAuthError(
              response.error,
              "Gagal menyimpan sesi Google.",
            ),
          };
        }
        session = response.data.session;
      }

      if (!session)
        return { error: "Sesi login Google tidak ditemukan. Coba lagi." };

      await applySupabaseSession(session);
      void writeAudit({
        actorId: session.user.id,
        actorEmail: session.user.email,
        action: "login_google",
        description: `Login Google: ${session.user.email}`,
      });
      return { error: null };
    });

  const registerWithEmail = ({
    name,
    email,
    phone,
    password,
  }: {
    name: string;
    email: string;
    phone?: string;
    password: string;
  }): Promise<AuthResult> =>
    runAuth(async () => {
      const cleanName = name.trim();
      const cleanEmail = email.trim();
      const cleanPhone = phone?.trim() || "";

      if (!cleanName) return { error: "Nama lengkap tidak boleh kosong." };
      if (!isValidEmail(cleanEmail))
        return { error: "Masukkan alamat email yang valid." };
      if (!isValidPhone(cleanPhone))
        return { error: "Masukkan nomor HP yang valid (8–15 digit)." };
      if (password.length < 6 || !password.trim()) {
        return {
          error: "Password minimal 6 karakter dan tidak boleh hanya spasi.",
        };
      }

      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: { data: { name: cleanName, phone: cleanPhone } },
      });

      if (error)
        return {
          error: translateAuthError(
            error,
            "Gagal mendaftar. Silakan coba lagi.",
          ),
        };

      if (!data.session) {
        // Tidak mengirim audit dari klien tanpa sesi terautentikasi.
        return { error: null, needsEmailConfirmation: true };
      }

      await applySupabaseSession(data.session);
      void writeAudit({
        actorId: data.session.user.id,
        actorName: cleanName,
        actorEmail: cleanEmail,
        action: "register",
        description: `Registrasi akun baru: ${cleanEmail}`,
      });
      return { error: null, needsEmailConfirmation: false };
    });

  const updateProfile = async (data: {
    name?: string;
    email?: string;
    phone?: string;
    avatar?: string;
  }) => {
    const nextName = data.name !== undefined ? data.name.trim() : undefined;
    const nextPhone =
      data.phone !== undefined ? data.phone.trim() || null : undefined;
    const nextAvatar =
      data.avatar !== undefined ? data.avatar.trim() : undefined;

    if (!userId || currentUserId.current !== userId)
      throw new Error("Silakan masuk kembali.");
    if (data.email !== undefined && data.email.trim() !== userEmail) {
      throw new Error("Email akun tidak dapat diubah melalui profil.");
    }
    if (nextName !== undefined && !nextName)
      throw new Error("Nama lengkap tidak boleh kosong.");
    if (nextPhone !== undefined && (!nextPhone || !isValidPhone(nextPhone))) {
      throw new Error("Masukkan nomor HP yang valid (8–15 digit).");
    }
    if (nextAvatar !== undefined && !isValidAvatar(nextAvatar)) {
      throw new Error("URL foto profil harus menggunakan HTTPS yang valid.");
    }

    const updates: Record<string, string | null> = {};
    if (nextName !== undefined) updates.name = nextName;
    if (nextPhone !== undefined) updates.phone = nextPhone;
    if (nextAvatar !== undefined) updates.avatar_url = nextAvatar;

    if (Object.keys(updates).length > 0) {
      const { data: updated, error } = await supabase
        .from("profiles")
        .update(updates)
        .eq("id", userId)
        .select("id")
        .single();
      if (error || !updated)
        throw new Error(
          translateAuthError(
            error,
            "Gagal menyimpan profil. Periksa akses dan coba lagi.",
          ),
        );
    }
    if (currentUserId.current !== userId) return;
    if (nextName !== undefined) setUserName(nextName);
    if (nextPhone !== undefined) setUserPhone(nextPhone);
    if (nextAvatar !== undefined) setAvatarUri(nextAvatar || DEFAULT_AVATAR);
  };

  const logout = async () => {
    if (userId) {
      void writeAudit({
        actorId: userId,
        actorName: userName,
        actorEmail: userEmail,
        actorRole: userRole,
        action: "logout",
        description: `Logout: ${userEmail || userName}`,
      });
    }
    try {
      const { error } = await supabase.auth.signOut({ scope: "local" });
      if (error) throw error;
      await applySupabaseSession(null);
    } catch (error) {
      throw new Error(
        translateAuthError(error, "Gagal keluar. Silakan coba lagi."),
      );
    }
  };

  return (
    <AuthContext.Provider
      value={{
        isReady,
        isLoggedIn,
        userId,
        userEmail,
        userName,
        userPhone,
        userRole,
        isSuperAdmin,
        isAdminOrAbove,
        avatarUri,
        loginWithEmail,
        loginWithGoogle,
        registerWithEmail,
        updateProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth harus digunakan di dalam AuthProvider");
  }
  return ctx;
}
