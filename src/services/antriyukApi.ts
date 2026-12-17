import { supabase } from "../lib/supabase";
import { type PlaceItem, type ServiceItem } from "../data/places";
import type { Queue, QueueStatus } from "../data/queues";
import type { UserRole } from "../context/AuthContext";

export type ProfileRecord = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  role: UserRole;
  created_at: string;
};

export type AuditLogRecord = {
  id: number;
  actor_id: string | null;
  actor_name: string | null;
  actor_email: string | null;
  actor_role: string | null;
  action: string;
  target_type: string | null;
  target_id: string | null;
  description: string;
  old_values: Record<string, any> | null;
  new_values: Record<string, any> | null;
  ip_address: string | null;
  created_at: string;
};

let cachedIp: string | null = null;

export async function fetchClientIp(): Promise<string | null> {
  if (cachedIp) return cachedIp;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    const res = await fetch("https://api.ipify.org?format=json", {
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!res.ok) return null;
    const json = await res.json();
    if (typeof json?.ip === "string") {
      cachedIp = json.ip;
      return cachedIp;
    }
    return null;
  } catch {
    return null;
  }
}

export async function logAuditEvent(params: {
  actorId?: string | null;
  actorName?: string | null;
  actorEmail?: string | null;
  actorRole?: string | null;
  action: string;
  targetType?: string;
  targetId?: string;
  description: string;
  oldValues?: Record<string, any>;
  newValues?: Record<string, any>;
}): Promise<void> {
  try {
    let actorId = params.actorId ?? null;
    let actorName = params.actorName ?? null;
    let actorEmail = params.actorEmail ?? null;
    let actorRole = params.actorRole ?? null;

    if (!actorId || !actorEmail || !actorName || !actorRole) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        actorId = actorId ?? user.id;
        actorEmail = actorEmail ?? user.email ?? null;
        if (!actorName || !actorRole) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("name, role")
            .eq("id", user.id)
            .maybeSingle();
          actorName = actorName ?? profile?.name ?? null;
          actorRole = actorRole ?? profile?.role ?? null;
        }
      }
    }

    const ip = await fetchClientIp();
    await supabase.from("audit_logs").insert({
      actor_id: actorId,
      actor_name: actorName,
      actor_email: actorEmail,
      actor_role: actorRole,
      action: params.action,
      target_type: params.targetType ?? null,
      target_id: params.targetId ?? null,
      description: params.description,
      old_values: params.oldValues ?? null,
      new_values: params.newValues ?? null,
      ip_address: ip,
    });
  } catch {
    // Jangan ganggu alur utama
  }
}

function mapPlace(p: any): PlaceItem {
  return {
    id: p.id,
    name: p.name,
    category: p.category,
    address: p.address,
    isOpen: p.is_open,
    imageUrl: p.image_url,
    image: p.image_url,
    description: p.description ?? undefined,
    hours: p.hours ?? undefined,
    services: (p.services ?? []).map(
      (s: any): ServiceItem => ({
        id: s.id,
        name: s.name,
        queue: s.queue_count,
        duration: s.estimated_minutes,
        queueCount: s.queue_count,
        estimatedMinutes: s.estimated_minutes,
      }),
    ),
  };
}

function mapQueue(q: any): Queue {
  return {
    id: q.id,
    placeId: q.place_id,
    serviceId: q.service_id,
    placeName: q.place_name,
    serviceName: q.service_name,
    number: q.ticket_number,
    currentServingNumber: q.current_serving_number ?? "A-001",
    position: q.position,
    estimatedTime: q.estimated_time,
    status: q.status as QueueStatus,
    createdAt: new Date(q.created_at).toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }),
  };
}

export async function fetchPlacesWithServices(): Promise<PlaceItem[]> {
  const { data, error } = await supabase
    .from("places")
    .select(
      "id, name, category, address, is_open, image_url, description, hours, services (id, name, queue_count, estimated_minutes)",
    )
    .order("name", { ascending: true });
  if (error) throw error;
  return (data ?? []).map(mapPlace);
}

export async function fetchPlaceById(
  placeId?: string | number,
): Promise<PlaceItem | null> {
  if (!placeId) return null;
  const { data, error } = await supabase
    .from("places")
    .select(
      "id, name, category, address, is_open, image_url, description, hours, services (id, name, queue_count, estimated_minutes)",
    )
    .eq("id", String(placeId))
    .maybeSingle();
  if (error) throw error;
  return data ? mapPlace(data) : null;
}

export async function fetchQueues(userId?: string | null): Promise<Queue[]> {
  if (!userId) return [];
  try {
    const { data, error } = await supabase
      .from("queues")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return (data ?? []).map(mapQueue);
  } catch (err) {
    console.warn("Gagal ambil queues dari Supabase:", err);
    return [];
  }
}

export async function fetchAllQueuesAdmin(): Promise<
  (Queue & { userName?: string; userEmail?: string })[]
> {
  const { data, error } = await supabase
    .from("queues")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []).map((q: any) => ({
    ...mapQueue(q),
    userName: q.user_name ?? undefined,
    userEmail: q.user_email ?? undefined,
  }));
}

export async function fetchQueueById(
  queueId: string | number,
  userId?: string | null,
): Promise<Queue | null> {
  const numId = Number(queueId);
  if (!userId || !Number.isSafeInteger(numId) || numId <= 0) return null;

  try {
    const { data, error } = await supabase
      .from("queues")
      .select("*")
      .eq("id", numId)
      .eq("user_id", userId)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;
    return mapQueue(data);
  } catch (err) {
    console.warn("Gagal ambil detail tiket dari Supabase:", err);
    return null;
  }
}

export async function takeQueueTicket(params: {
  userId?: string | null;
  placeId: string;
  serviceId: string;
  note?: string;
}): Promise<Queue> {
  if (!params.userId) throw new Error("Silakan masuk kembali.");
  const { data, error } = await supabase.rpc("take_queue_ticket", {
    p_user_id: params.userId ?? null,
    p_place_id: params.placeId,
    p_service_id: params.serviceId,
    p_note: params.note ?? null,
  });

  if (error) throw error;
  const created = mapQueue(data);

  void logAuditEvent({
    actorId: params.userId,
    action: "queue_created",
    targetType: "queue",
    targetId: String(created.id),
    description: `Mengambil tiket ${created.number} (${created.serviceName} - ${created.placeName})`,
    newValues: { status: created.status, ticket_number: created.number },
  });

  return created;
}

export async function updateQueueStatusAdmin(
  queueId: number,
  status: QueueStatus,
  actor?: { id?: string | null; email?: string | null; role?: string | null },
): Promise<void> {
  const updates: Record<string, any> = { status };
  if (status === "Selesai" || status === "Dibatalkan") {
    updates.position = 0;
    updates.estimated_time = 0;
  } else if (status === "Dipanggil") {
    updates.position = 1;
  }

  const { data, error } = await supabase
    .from("queues")
    .update(updates)
    .eq("id", queueId)
    .select("id")
    .single();

  if (error || !data)
    throw new Error(
      error?.message || "Antrean tidak ditemukan atau akses ditolak.",
    );

  void logAuditEvent({
    actorId: actor?.id,
    actorEmail: actor?.email,
    actorRole: actor?.role,
    action: `queue_${status.toLowerCase()}`,
    targetType: "queue",
    targetId: String(queueId),
    description: `Mengubah status tiket #${queueId} menjadi ${status}`,
    newValues: { status },
  });
}

export async function cancelQueueTicket(
  queueId: number,
  userId?: string | null,
): Promise<void> {
  if (!userId) throw new Error("Silakan masuk kembali.");
  const { data, error } = await supabase
    .from("queues")
    .update({ status: "Dibatalkan", position: 0, estimated_time: 0 })
    .eq("id", queueId)
    .eq("user_id", userId)
    .in("status", ["Menunggu", "Dipanggil"])
    .select("id")
    .single();
  if (error || !data)
    throw new Error(error?.message || "Antrean tidak dapat dibatalkan.");
  void logAuditEvent({
    actorId: userId,
    action: "queue_dibatalkan",
    targetType: "queue",
    targetId: String(queueId),
    description: "Membatalkan tiket sendiri",
  });
}

export async function deleteOwnQueueTicket(
  queueId: number,
  userId?: string | null,
): Promise<void> {
  if (!userId) throw new Error("Silakan masuk kembali.");
  const { data, error } = await supabase
    .from("queues")
    .delete()
    .eq("id", queueId)
    .eq("user_id", userId)
    .in("status", ["Selesai", "Dibatalkan"])
    .select("id")
    .single();
  if (error || !data)
    throw new Error(
      error?.message || "Riwayat tidak ditemukan atau akses ditolak.",
    );
  void logAuditEvent({
    actorId: userId,
    action: "queue_deleted",
    targetType: "queue",
    targetId: String(queueId),
    description: "Menghapus riwayat tiket sendiri",
  });
}

export async function deleteQueueTicket(queueId: number): Promise<void> {
  const { data, error } = await supabase
    .from("queues")
    .delete()
    .eq("id", queueId)
    .select("id")
    .single();
  if (error || !data)
    throw new Error(
      error?.message || "Antrean tidak ditemukan atau akses ditolak.",
    );

  void logAuditEvent({
    action: "queue_deleted",
    targetType: "queue",
    targetId: String(queueId),
    description: `Menghapus permanen tiket antrean #${queueId}`,
  });
}

export async function callNextQueue(
  currentQueueId?: number,
  nextQueueId?: number,
): Promise<void> {
  if (currentQueueId) await updateQueueStatusAdmin(currentQueueId, "Selesai");
  if (nextQueueId) await updateQueueStatusAdmin(nextQueueId, "Dipanggil");
}

// ===== ADMIN & SUPER API =====

export async function togglePlaceOpen(
  placeId: string,
  isOpen: boolean,
  actor?: { id?: string | null; email?: string | null; role?: string | null },
): Promise<void> {
  const { error } = await supabase
    .from("places")
    .update({ is_open: isOpen })
    .eq("id", placeId);

  if (error) throw error;

  void logAuditEvent({
    actorId: actor?.id,
    actorEmail: actor?.email,
    actorRole: actor?.role,
    action: "place_updated",
    targetType: "place",
    targetId: placeId,
    description: `Mengubah status tempat ${placeId} menjadi ${isOpen ? "Buka" : "Tutup"}`,
    newValues: { is_open: isOpen },
  });
}

export async function createPlaceWithService(params: {
  name: string;
  category: string;
  address: string;
  hours?: string;
  imageUrl?: string;
  serviceName: string;
  prefix?: string;
  estimatedMinutes?: number;
  actor?: { id?: string | null; email?: string | null; role?: string | null };
}): Promise<void> {
  const slug = params.name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const placeId = `${slug}-${Date.now().toString().slice(-4)}`;
  const serviceSlug = params.serviceName
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const serviceId = `${placeId}-${serviceSlug}`;

  const { error: placeErr } = await supabase.from("places").insert({
    id: placeId,
    name: params.name.trim(),
    category: params.category.trim(),
    address: params.address.trim(),
    hours: params.hours?.trim() || "08.00 - 17.00 WIB",
    is_open: true,
    image_url:
      params.imageUrl?.trim() ||
      "https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=900&q=80",
    description: `Layanan ${params.category.trim()} di ${params.address.trim()}.`,
  });

  if (placeErr) throw placeErr;

  const { error: svcErr } = await supabase.from("services").insert({
    id: serviceId,
    place_id: placeId,
    name: params.serviceName.trim(),
    prefix: (params.prefix?.trim().charAt(0) || "A").toUpperCase(),
    queue_count: 0,
    estimated_minutes: params.estimatedMinutes || 15,
  });

  if (svcErr) throw svcErr;

  void logAuditEvent({
    actorId: params.actor?.id,
    actorEmail: params.actor?.email,
    actorRole: params.actor?.role,
    action: "place_created",
    targetType: "place",
    targetId: placeId,
    description: `Menambah tempat layanan baru: ${params.name.trim()} (${params.serviceName.trim()})`,
    newValues: { name: params.name.trim(), category: params.category.trim() },
  });
}

export async function fetchAllProfiles(): Promise<ProfileRecord[]> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, name, email, phone, role, created_at")
    .order("created_at", { ascending: true });

  if (error) throw error;
  return (data ?? []) as ProfileRecord[];
}

export async function updateUserRoleSuperAdmin(
  targetUserId: string,
  newRole: UserRole,
): Promise<ProfileRecord> {
  const ip = await fetchClientIp();
  const { data, error } = await supabase.rpc("super_admin_update_user_role", {
    p_target_id: targetUserId,
    p_new_role: newRole,
    p_ip: ip,
  });

  if (error) throw error;
  return data as ProfileRecord;
}

export async function fetchAuditLogs(): Promise<AuditLogRecord[]> {
  const { data, error } = await supabase
    .from("audit_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) throw error;
  return (data ?? []) as AuditLogRecord[];
}

export async function deleteAuditLogSuperAdmin(logId: number): Promise<void> {
  const { error } = await supabase.rpc("super_admin_delete_audit_log", {
    p_log_id: logId,
  });
  if (error) throw error;
}

export async function clearAuditLogsSuperAdmin(): Promise<void> {
  const { error } = await supabase.rpc("super_admin_clear_audit_logs");
  if (error) throw error;
}
