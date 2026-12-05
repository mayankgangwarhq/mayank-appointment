import type { BookingStatus, MeetingMode, MeetingPurpose } from "@/lib/constants";
import type {
  DashboardStats,
  LiveCameraSettingState,
  PublicBookingStatusSummary,
  SerializedAppointment,
} from "@/types/appointment";

const TOKEN_STORAGE_KEY = "mmg_admin_token";
let inMemoryToken: string | null = null;

export class ApiError extends Error {
  readonly status: number;
  readonly fieldErrors?: Record<string, string>;
  readonly errorCode?: string;

  constructor(
    status: number,
    message: string,
    options?: {
      fieldErrors?: Record<string, string>;
      errorCode?: string;
    }
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = options?.fieldErrors;
    this.errorCode = options?.errorCode;
  }
}

const PRODUCTION_API_URL = "https://mayank-appointment.onrender.com";

export function getApiBaseUrl(): string {
  const configured =
    process.env.NEXT_PUBLIC_API_URL?.trim() ||
    process.env.VITE_API_URL?.trim() ||
    "";

  if (configured) {
    return configured.replace(/\/+$/, "");
  }

  if (process.env.NODE_ENV === "development") {
    return "http://127.0.0.1:8787";
  }

  return PRODUCTION_API_URL;
}

export function getStoredAdminToken(): string | null {
  if (inMemoryToken) return inMemoryToken;
  if (typeof window === "undefined") return null;
  try {
    const token = window.sessionStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      inMemoryToken = token;
    }
    return token;
  } catch {
    return inMemoryToken;
  }
}

export function setStoredAdminToken(token: string | null): void {
  inMemoryToken = token;
  if (typeof window === "undefined") return;
  try {
    if (token) {
      window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

async function requestJson<T>(
  path: string,
  options?: RequestInit & { requireAuth?: boolean }
): Promise<T> {
  const baseUrl = getApiBaseUrl();
  const headers = new Headers(options?.headers);

  if (options?.requireAuth) {
    const token = getStoredAdminToken();
    if (token && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  const controller = new AbortController();
  const timeoutId =
    typeof window !== "undefined"
      ? window.setTimeout(() => controller.abort(), 45000)
      : undefined;

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers,
      credentials: "include",
      cache: "no-store",
      signal: options?.signal ?? controller.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiError(
        504,
        "Request timed out while waiting for the backend server. Please try again."
      );
    }
    throw err;
  } finally {
    if (timeoutId !== undefined) {
      window.clearTimeout(timeoutId);
    }
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401 && options?.requireAuth) {
      setStoredAdminToken(null);
    }
    const msg =
      (data && typeof data.error === "string" && data.error) ||
      `Request failed (${response.status}).`;
    throw new ApiError(response.status, msg, {
      fieldErrors:
        data && typeof data.fieldErrors === "object"
          ? (data.fieldErrors as Record<string, string>)
          : undefined,
      errorCode:
        data && typeof data.errorCode === "string"
          ? data.errorCode
          : undefined,
    });
  }

  return data as T;
}

export interface CreateBookingPayload {
  bookingId: string;
  fullName: string;
  meetingPurpose: MeetingPurpose;
  preferredDate: string;
  preferredTime: string;
  meetingMode: MeetingMode;
  status: "PENDING";
  hasPhoto?: boolean;
  emailNotificationConfigured?: boolean;
  createdAt: string;
}

export async function fetchPublicCameraSetting(): Promise<boolean> {
  const data = await requestJson<{ liveCameraEnabled?: boolean }>(
    "/api/settings/camera",
    { method: "GET" }
  );
  return typeof data.liveCameraEnabled === "boolean"
    ? data.liveCameraEnabled
    : true;
}

export async function createAppointment(
  body: FormData | Record<string, unknown>
): Promise<CreateBookingPayload> {
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  const data = await requestJson<{ booking: CreateBookingPayload }>(
    "/api/appointments",
    {
      method: "POST",
      headers: isFormData ? undefined : { "Content-Type": "application/json" },
      body: isFormData ? body : JSON.stringify(body),
    }
  );
  return data.booking;
}

export async function lookupBookingStatus(
  bookingId: string
): Promise<PublicBookingStatusSummary> {
  const normalized = bookingId.trim().toUpperCase();
  const data = await requestJson<{ booking: PublicBookingStatusSummary }>(
    `/api/appointments/status/${encodeURIComponent(normalized)}`,
    { method: "GET" }
  );
  return data.booking;
}

export async function loginAdmin(
  email: string,
  password: string
): Promise<{ ok: boolean; email: string; token?: string }> {
  const data = await requestJson<{
    ok: boolean;
    email: string;
    token?: string;
  }>("/api/admin/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  if (data.token) {
    setStoredAdminToken(data.token);
  }
  return data;
}

export async function logoutAdmin(): Promise<void> {
  try {
    await requestJson<{ ok: boolean }>("/api/admin/logout", {
      method: "POST",
      requireAuth: true,
    });
  } finally {
    setStoredAdminToken(null);
  }
}

export async function getAdminSession(): Promise<{
  ok: boolean;
  email: string;
}> {
  return requestJson<{ ok: boolean; email: string }>("/api/admin/session", {
    method: "GET",
    requireAuth: true,
  });
}

export async function fetchAdminAppointments(filters: {
  search?: string;
  status?: string;
  date?: string;
}): Promise<{
  appointments: SerializedAppointment[];
  stats: DashboardStats;
}> {
  const params = new URLSearchParams();
  if (filters.search?.trim()) params.set("search", filters.search.trim());
  if (filters.status && filters.status !== "ALL") {
    params.set("status", filters.status);
  }
  if (filters.date) params.set("date", filters.date);

  const query = params.toString();
  return requestJson<{
    appointments: SerializedAppointment[];
    stats: DashboardStats;
  }>(`/api/appointments${query ? `?${query}` : ""}`, {
    method: "GET",
    requireAuth: true,
  });
}

export async function updateAppointmentStatus(
  bookingId: string,
  payload: { status: BookingStatus; adminNotes?: string }
): Promise<SerializedAppointment> {
  const data = await requestJson<{ appointment: SerializedAppointment }>(
    `/api/appointments/${encodeURIComponent(bookingId)}`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      requireAuth: true,
    }
  );
  return data.appointment;
}

export async function deleteAppointment(bookingId: string): Promise<void> {
  await requestJson<{ ok: boolean }>(
    `/api/appointments/${encodeURIComponent(bookingId)}`,
    {
      method: "DELETE",
      requireAuth: true,
    }
  );
}

export async function fetchAdminCameraSetting(): Promise<LiveCameraSettingState> {
  return requestJson<LiveCameraSettingState>("/api/admin/settings", {
    method: "GET",
    requireAuth: true,
  });
}

export async function updateAdminCameraSetting(
  liveCameraEnabled: boolean
): Promise<LiveCameraSettingState> {
  return requestJson<LiveCameraSettingState>("/api/admin/settings", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ liveCameraEnabled }),
    requireAuth: true,
  });
}

export async function fetchAppointmentPhotoBlobUrl(
  bookingId: string
): Promise<string> {
  const baseUrl = getApiBaseUrl();
  const headers = new Headers();
  const token = getStoredAdminToken();
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(
    `${baseUrl}/api/appointments/${encodeURIComponent(bookingId)}/photo`,
    {
      method: "GET",
      headers,
      credentials: "include",
      cache: "no-store",
    }
  );

  if (res.status === 401) {
    setStoredAdminToken(null);
    throw new ApiError(401, "Unauthorized");
  }
  if (!res.ok) {
    throw new ApiError(res.status, "Unable to load photo from private storage.");
  }

  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

export async function downloadAdminExcel(params: {
  status: string;
  search?: string;
  date?: string;
}): Promise<void> {
  const baseUrl = getApiBaseUrl();
  const query = new URLSearchParams();
  query.set("status", params.status || "ALL");
  if (params.search?.trim()) query.set("search", params.search.trim());
  if (params.date) query.set("date", params.date);

  const headers = new Headers();
  const token = getStoredAdminToken();
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${baseUrl}/api/admin/export?${query.toString()}`, {
    method: "GET",
    headers,
    credentials: "include",
    cache: "no-store",
  });

  if (res.status === 401) {
    setStoredAdminToken(null);
    throw new ApiError(401, "Session expired. Please sign in again.");
  }
  if (!res.ok) {
    const errJson = await res.json().catch(() => null);
    throw new ApiError(
      res.status,
      errJson?.error ?? "Failed to export Excel workbook."
    );
  }

  const disposition = res.headers.get("Content-Disposition") ?? "";
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const filename =
    match?.[1] ||
    `Meet-Mayank-Gangwar-${(params.status || "ALL").toLowerCase()}.xlsx`;

  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}
