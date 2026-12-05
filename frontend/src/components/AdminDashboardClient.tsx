"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Ban,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Download,
  ExternalLink,
  Eye,
  Globe,
  Loader2,
  LogOut,
  MapPin,
  MessageCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import {
  BookingStatus,
  formatTimeDisplay,
  SITE_NAME,
} from "@/lib/constants";
import {
  ApiError,
  deleteAppointment,
  downloadAdminExcel,
  fetchAdminAppointments,
  fetchAdminCameraSetting,
  fetchAppointmentPhotoBlobUrl,
  getAdminSession,
  logoutAdmin,
  updateAdminCameraSetting,
  updateAppointmentStatus,
} from "@/services/api";
import type {
  DashboardStats,
  SerializedAppointment,
} from "@/types/appointment";

const EXPORT_OPTIONS = [
  { key: "ALL", label: "All Appointments" },
  { key: "PENDING", label: "Pending Appointments" },
  { key: "CONFIRMED", label: "Confirmed Appointments" },
  { key: "DECLINED", label: "Declined Appointments" },
  { key: "CANCELLED", label: "Cancelled Appointments" },
] as const;

function StatusBadge({ status }: { status: BookingStatus }) {
  const styles: Record<BookingStatus, string> = {
    PENDING: "bg-amber-50 text-amber-700 ring-amber-200/80",
    CONFIRMED: "bg-emerald-50 text-[#059669] ring-emerald-200/80",
    DECLINED: "bg-rose-50 text-rose-700 ring-rose-200/80",
    CANCELLED: "bg-slate-100 text-slate-700 ring-slate-300/80",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${styles[status]}`}
    >
      {status}
    </span>
  );
}

function formatDateTime(iso: string | null): string {
  if (!iso) return "-";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function AdminDashboardClient() {
  const router = useRouter();
  const [adminEmail, setAdminEmail] = useState("");
  const [authChecked, setAuthChecked] = useState(false);
  const [appointments, setAppointments] = useState<SerializedAppointment[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    totalAppointments: 0,
    pendingAppointments: 0,
    confirmedAppointments: 0,
    declinedAppointments: 0,
    cancelledAppointments: 0,
    todayAppointments: 0,
    todayDate: "",
  });

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [dateFilter, setDateFilter] = useState<string>("");

  const [loading, setLoading] = useState(true);
  const [statsLoaded, setStatsLoaded] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [busyBookingId, setBusyBookingId] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  const [selectedAppointment, setSelectedAppointment] =
    useState<SerializedAppointment | null>(null);
  const [notesDraft, setNotesDraft] = useState("");
  const [savingNotes, setSavingNotes] = useState(false);
  const [deleteTarget, setDeleteTarget] =
    useState<SerializedAppointment | null>(null);

  const [liveCameraEnabled, setLiveCameraEnabled] = useState(true);
  const [cameraPersisted, setCameraPersisted] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [togglingCamera, setTogglingCamera] = useState(false);
  const [photoLoadError, setPhotoLoadError] = useState(false);
  const [photoLoading, setPhotoLoading] = useState(false);
  const [photoBlobUrl, setPhotoBlobUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getAdminSession()
      .then((session) => {
        if (cancelled) return;
        setAdminEmail(session.email);
        setAuthChecked(true);
      })
      .catch(() => {
        if (!cancelled) {
          router.replace("/admin/login");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [router]);

  useEffect(() => {
    let activeUrl: string | null = null;
    let cancelled = false;

    if (!selectedAppointment?.hasPhoto) {
      setPhotoBlobUrl(null);
      setPhotoLoading(false);
      return;
    }

    setPhotoLoading(true);
    setPhotoLoadError(false);
    setPhotoBlobUrl(null);

    fetchAppointmentPhotoBlobUrl(selectedAppointment.bookingId)
      .then((url) => {
        if (cancelled) {
          URL.revokeObjectURL(url);
          return;
        }
        activeUrl = url;
        setPhotoBlobUrl(url);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) {
          router.replace("/admin/login");
          return;
        }
        setPhotoLoadError(true);
      })
      .finally(() => {
        if (!cancelled) {
          setPhotoLoading(false);
        }
      });

    return () => {
      cancelled = true;
      if (activeUrl) {
        URL.revokeObjectURL(activeUrl);
      }
    };
  }, [selectedAppointment?.bookingId, selectedAppointment?.hasPhoto, router]);

  const showToast = useCallback((type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4000);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 250);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (
        exportMenuRef.current &&
        !exportMenuRef.current.contains(e.target as Node)
      ) {
        setExportOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const fetchAppointments = useCallback(async () => {
    if (!authChecked) return;
    setLoading(true);
    setError("");
    try {
      const data = await fetchAdminAppointments({
        search: debouncedSearch,
        status: statusFilter,
        date: dateFilter,
      });

      setAppointments(data.appointments ?? []);
      if (data.stats) {
        setStats(data.stats);
        setStatsLoaded(true);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        router.replace("/admin/login");
        return;
      }
      setStatsLoaded(false);
      setError(
        err instanceof ApiError
          ? err.message
          : "Network error while loading appointments."
      );
    } finally {
      setLoading(false);
    }
  }, [authChecked, debouncedSearch, statusFilter, dateFilter, router]);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  const fetchCameraSetting = useCallback(async () => {
    if (!authChecked) return;
    try {
      const data = await fetchAdminCameraSetting();
      setLiveCameraEnabled(data.liveCameraEnabled);
      setCameraPersisted(Boolean(data.persisted));
      setCameraError(typeof data.error === "string" ? data.error : "");
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        router.replace("/admin/login");
        return;
      }
      setCameraError(
        err instanceof ApiError
          ? err.message
          : "Network error while checking Live Camera setting."
      );
    }
  }, [authChecked, router]);

  useEffect(() => {
    fetchCameraSetting();
  }, [fetchCameraSetting]);

  async function handleToggleLiveCamera() {
    const nextValue = !liveCameraEnabled;
    setTogglingCamera(true);
    try {
      const data = await updateAdminCameraSetting(nextValue);
      setLiveCameraEnabled(Boolean(data.liveCameraEnabled));
      setCameraPersisted(Boolean(data.persisted));
      setCameraError("");
      showToast(
        "success",
        `Live Camera / Photo Capture turned ${
          data.liveCameraEnabled ? "ON" : "OFF"
        }.`
      );
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : "Network error while updating Live Camera setting.";
      if (err instanceof ApiError && err.status === 401) {
        router.replace("/admin/login");
        return;
      }
      setCameraError(msg);
      showToast("error", msg);
    } finally {
      setTogglingCamera(false);
    }
  }

  async function handleUpdateStatus(bookingId: string, status: BookingStatus) {
    setBusyBookingId(bookingId);
    try {
      const updated = await updateAppointmentStatus(bookingId, { status });
      if (selectedAppointment?.bookingId === bookingId) {
        setSelectedAppointment(updated);
      }

      await fetchAppointments();
      showToast("success", `${bookingId} marked ${status}.`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        router.replace("/admin/login");
        return;
      }
      showToast(
        "error",
        err instanceof ApiError
          ? err.message
          : "Network error while updating appointment."
      );
    } finally {
      setBusyBookingId(null);
    }
  }

  async function handleSaveNotes() {
    if (!selectedAppointment) return;
    setSavingNotes(true);
    try {
      const updated = await updateAppointmentStatus(
        selectedAppointment.bookingId,
        {
          status: selectedAppointment.status,
          adminNotes: notesDraft,
        }
      );
      setSelectedAppointment(updated);
      await fetchAppointments();
      showToast("success", "Admin notes saved.");
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        router.replace("/admin/login");
        return;
      }
      showToast(
        "error",
        err instanceof ApiError
          ? err.message
          : "Network error while saving notes."
      );
    } finally {
      setSavingNotes(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    const targetId = deleteTarget.bookingId;
    setBusyBookingId(targetId);
    try {
      await deleteAppointment(targetId);

      if (selectedAppointment?.bookingId === targetId) {
        setSelectedAppointment(null);
      }
      setDeleteTarget(null);
      await fetchAppointments();
      showToast("success", `Deleted record ${targetId}.`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        router.replace("/admin/login");
        return;
      }
      showToast(
        "error",
        err instanceof ApiError
          ? err.message
          : "Network error while deleting record."
      );
    } finally {
      setBusyBookingId(null);
    }
  }

  async function handleLogout() {
    await logoutAdmin().catch(() => undefined);
    router.replace("/admin/login");
  }

  async function handleDownloadExcel(status: string) {
    setExportOpen(false);
    try {
      await downloadAdminExcel({
        status,
        search: debouncedSearch,
        date: dateFilter,
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        router.replace("/admin/login");
        return;
      }
      showToast(
        "error",
        err instanceof ApiError
          ? err.message
          : "Failed to export Excel workbook."
      );
    }
  }

  function openDetailModal(item: SerializedAppointment) {
    setSelectedAppointment(item);
    setNotesDraft(item.adminNotes || "");
    setPhotoLoadError(false);
  }

  if (!authChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-slate-600">
        <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-medium shadow-2xs">
          <Loader2 className="h-4 w-4 animate-spin text-[#059669]" />
          <span>Verifying admin session...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F172A] text-sm font-bold text-white">
              MG
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-[#0F172A] sm:text-base">
                {SITE_NAME} — Admin Dashboard
              </h1>
              <p className="text-xs text-slate-500">Signed in as {adminEmail}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => {
                void fetchAppointments();
                void fetchCameraSetting();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
              <span>Refresh</span>
            </button>

            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Booking Page</span>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Toast notification */}
        {toast && (
          <div
            role="status"
            className={`mb-5 flex items-center justify-between rounded-xl border px-4 py-3 text-sm font-medium shadow-xs ${
              toast.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            <span>{toast.text}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="ml-4 opacity-70 hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* 6 Metrics Cards */}
        <section className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <p className="text-xs font-semibold text-slate-500">
              Total Appointments
            </p>
            <p className="mt-2 text-2xl font-extrabold tracking-tight text-[#0F172A]">
              {statsLoaded ? stats.totalAppointments : "—"}
            </p>
          </div>

          <div className="rounded-2xl border border-amber-200/80 bg-white p-4 shadow-2xs">
            <p className="text-xs font-semibold text-amber-700">
              Pending Appointments
            </p>
            <p className="mt-2 text-2xl font-extrabold tracking-tight text-amber-700">
              {statsLoaded ? stats.pendingAppointments : "—"}
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-200/80 bg-white p-4 shadow-2xs">
            <p className="text-xs font-semibold text-[#059669]">
              Confirmed Appointments
            </p>
            <p className="mt-2 text-2xl font-extrabold tracking-tight text-[#059669]">
              {statsLoaded ? stats.confirmedAppointments : "—"}
            </p>
          </div>

          <div className="rounded-2xl border border-rose-200/80 bg-white p-4 shadow-2xs">
            <p className="text-xs font-semibold text-rose-700">
              Declined Appointments
            </p>
            <p className="mt-2 text-2xl font-extrabold tracking-tight text-rose-700">
              {statsLoaded ? stats.declinedAppointments : "—"}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <p className="text-xs font-semibold text-slate-600">
              Cancelled Appointments
            </p>
            <p className="mt-2 text-2xl font-extrabold tracking-tight text-slate-700">
              {statsLoaded ? (stats.cancelledAppointments ?? 0) : "—"}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <p className="text-xs font-semibold text-slate-500">
              Today&apos;s Appointments
            </p>
            <p className="mt-2 text-2xl font-extrabold tracking-tight text-[#0F172A]">
              {statsLoaded ? stats.todayAppointments : "—"}
            </p>
          </div>
        </section>

        {/* Admin Live Camera Control */}
        <section className="mt-6 flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                liveCameraEnabled
                  ? "bg-emerald-50 text-[#059669] ring-1 ring-emerald-200/80"
                  : "bg-slate-100 text-slate-500"
              }`}
            >
              <Camera className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-[#0F172A]">
                  Live Camera / Photo Capture
                </h2>
                <span
                  className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    liveCameraEnabled
                      ? "bg-emerald-50 text-[#059669] ring-1 ring-emerald-200/80"
                      : "bg-slate-100 text-slate-600 ring-1 ring-slate-200"
                  }`}
                >
                  {liveCameraEnabled ? "ON" : "OFF"}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                {liveCameraEnabled
                  ? "Visitors can optionally take and attach a live photo on the booking page."
                  : "Live camera capture is hidden for visitors and blocked on the server."}
                {!cameraPersisted ? " (Default ON)" : ""}
              </p>
              {cameraError && (
                <p className="mt-1 text-xs font-medium text-amber-700">
                  Persistence warning: {cameraError}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={liveCameraEnabled}
            aria-label="Toggle Live Camera / Photo Capture"
            disabled={togglingCamera}
            onClick={handleToggleLiveCamera}
            className={`inline-flex shrink-0 items-center gap-2.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-[#059669]/30 disabled:opacity-60 ${
              liveCameraEnabled
                ? "border-emerald-200 bg-emerald-50/70 text-[#059669] hover:bg-emerald-100"
                : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
            }`}
          >
            <span
              className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                liveCameraEnabled ? "bg-[#059669]" : "bg-slate-300"
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${
                  liveCameraEnabled ? "translate-x-4" : "translate-x-1"
                }`}
              />
            </span>
            <span>
              {togglingCamera
                ? "Saving..."
                : liveCameraEnabled
                ? "Turn OFF"
                : "Turn ON"}
            </span>
          </button>
        </section>

        {/* Search, Filter & Excel Export Bar */}
        <section className="mt-6 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-3">
              {/* Search */}
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, email, phone, or ID..."
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2 pl-9 pr-3 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#059669] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#059669]/20"
                />
              </div>

              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter by status"
                className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm font-medium text-[#0F172A] focus:border-[#059669] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#059669]/20"
              >
                <option value="ALL">All Statuses</option>
                <option value="PENDING">Pending</option>
                <option value="CONFIRMED">Confirmed</option>
                <option value="DECLINED">Declined</option>
                <option value="CANCELLED">Cancelled</option>
              </select>

              {/* Date Filter */}
              <div className="flex items-center gap-1.5">
                <input
                  type="date"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  aria-label="Filter by appointment date"
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] focus:border-[#059669] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#059669]/20"
                />
                {dateFilter && (
                  <button
                    type="button"
                    onClick={() => setDateFilter("")}
                    title="Clear date filter"
                    className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-100"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Excel Export Dropdown */}
            <div className="relative" ref={exportMenuRef}>
              <button
                type="button"
                onClick={() => setExportOpen((prev) => !prev)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#059669] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#047857] lg:w-auto"
              >
                <Download className="h-4 w-4" />
                <span>Download Excel (.xlsx)</span>
                <ChevronDown className="h-4 w-4" />
              </button>

              {exportOpen && (
                <div className="absolute right-0 z-30 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                  <p className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Export Latest Records
                  </p>
                  {(debouncedSearch.trim() || dateFilter) && (
                    <div className="mb-1 rounded-lg bg-emerald-50/70 px-3 py-1.5 text-[11px] font-medium text-[#059669]">
                      Respects active search &amp; date filters
                    </div>
                  )}
                  {EXPORT_OPTIONS.map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => handleDownloadExcel(opt.key)}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-700 transition hover:bg-emerald-50 hover:text-[#059669]"
                    >
                      <span>{opt.label}</span>
                      <Download className="h-3.5 w-3.5 opacity-60" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Appointments List */}
        <section className="mt-5 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
          {error && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-red-100 bg-red-50 px-5 py-3.5 text-sm font-medium text-red-700">
              <span>{error}</span>
              <button
                type="button"
                onClick={() => {
                  void fetchAppointments();
                  void fetchCameraSetting();
                }}
                className="rounded-lg border border-red-200 bg-white px-3 py-1 text-xs font-semibold text-red-700 transition hover:bg-red-100"
              >
                Retry
              </button>
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center gap-2.5 py-20 text-sm font-medium text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin text-[#059669]" />
              <span>Loading appointments...</span>
            </div>
          ) : error ? (
            <div className="px-6 py-14 text-center">
              <p className="text-base font-semibold text-[#0F172A]">
                Unable to load live MongoDB records
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Resolve the database configuration issue above, then click Retry.
              </p>
            </div>
          ) : appointments.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <p className="text-base font-semibold text-[#0F172A]">
                No matching appointments found
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Try adjusting your search or filter criteria.
              </p>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden overflow-x-auto lg:block">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <th className="px-4 py-3.5">Booking ID</th>
                      <th className="px-4 py-3.5">Visitor</th>
                      <th className="px-4 py-3.5">Purpose & Mode</th>
                      <th className="px-4 py-3.5">Preferred Schedule</th>
                      <th className="px-4 py-3.5">Status</th>
                      <th className="px-4 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {appointments.map((item) => {
                      const isBusy = busyBookingId === item.bookingId;
                      const digits = item.whatsappNumber.replace(/\D/g, "");
                      return (
                        <tr
                          key={item.bookingId}
                          className="transition hover:bg-slate-50/80"
                        >
                          <td className="px-4 py-3.5 align-top">
                            <button
                              type="button"
                              onClick={() => openDetailModal(item)}
                              className="font-mono text-xs font-bold text-[#0F172A] hover:text-[#059669]"
                            >
                              {item.bookingId}
                            </button>
                            <p className="mt-1 text-[11px] text-slate-400">
                              {formatDateTime(item.createdAt)}
                            </p>
                            {item.hasPhoto && (
                              <span className="mt-1 inline-flex items-center gap-1 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-[#059669] ring-1 ring-emerald-200/70">
                                <Camera className="h-3 w-3" />
                                <span>Photo</span>
                              </span>
                            )}
                          </td>

                          <td className="px-4 py-3.5 align-top">
                            <p className="font-semibold text-[#0F172A]">
                              {item.fullName}
                            </p>
                            <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-600">
                              <span>{item.whatsappNumber}</span>
                              {digits && (
                                <a
                                  href={`https://wa.me/${digits}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Open WhatsApp chat with visitor"
                                  className="text-[#059669] hover:text-[#047857]"
                                >
                                  <MessageCircle className="h-3.5 w-3.5" />
                                </a>
                              )}
                            </div>
                            {item.company && (
                              <p className="mt-0.5 text-xs text-slate-400">
                                {item.company}
                              </p>
                            )}
                          </td>

                          <td className="px-4 py-3.5 align-top">
                            <p className="font-medium text-[#0F172A]">
                              {item.meetingPurpose}
                            </p>
                            <span className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500">
                              {item.meetingMode === "Online" ? (
                                <Globe className="h-3 w-3" />
                              ) : (
                                <MapPin className="h-3 w-3" />
                              )}
                              <span>{item.meetingMode}</span>
                            </span>
                          </td>

                          <td className="px-4 py-3.5 align-top">
                            <div className="flex items-center gap-1.5 text-xs font-medium text-[#0F172A]">
                              <Calendar className="h-3.5 w-3.5 text-slate-400" />
                              <span>{item.preferredDate || "Flexible"}</span>
                            </div>
                            <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                              <Clock className="h-3.5 w-3.5 text-slate-400" />
                              <span>
                                {item.preferredTime
                                  ? `${formatTimeDisplay(item.preferredTime)} IST`
                                  : "Flexible"}
                              </span>
                            </div>
                          </td>

                          <td className="px-4 py-3.5 align-top">
                            <StatusBadge status={item.status} />
                          </td>

                          <td className="px-4 py-3.5 text-right align-top">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openDetailModal(item)}
                                title="View full details"
                                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 transition hover:bg-slate-100 hover:text-[#0F172A]"
                              >
                                <Eye className="h-3.5 w-3.5" />
                              </button>

                              {item.status !== "CONFIRMED" && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    handleUpdateStatus(
                                      item.bookingId,
                                      "CONFIRMED"
                                    )
                                  }
                                  title="Confirm appointment"
                                  className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-1.5 text-[#059669] transition hover:bg-emerald-100 disabled:opacity-50"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                </button>
                              )}

                              {item.status !== "DECLINED" && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    handleUpdateStatus(
                                      item.bookingId,
                                      "DECLINED"
                                    )
                                  }
                                  title="Decline appointment"
                                  className="rounded-lg border border-amber-200 bg-amber-50/70 p-1.5 text-amber-700 transition hover:bg-amber-100 disabled:opacity-50"
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                </button>
                              )}

                              {item.status !== "CANCELLED" && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    handleUpdateStatus(
                                      item.bookingId,
                                      "CANCELLED"
                                    )
                                  }
                                  title="Cancel appointment"
                                  className="rounded-lg border border-slate-200 bg-slate-50 p-1.5 text-slate-600 transition hover:bg-slate-200 disabled:opacity-50"
                                >
                                  <Ban className="h-3.5 w-3.5" />
                                </button>
                              )}

                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setDeleteTarget(item)}
                                title="Delete record"
                                className="rounded-lg border border-rose-200 bg-rose-50/70 p-1.5 text-rose-600 transition hover:bg-rose-100 disabled:opacity-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card View */}
              <div className="divide-y divide-slate-100 lg:hidden">
                {appointments.map((item) => {
                  const isBusy = busyBookingId === item.bookingId;
                  return (
                    <div key={item.bookingId} className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="font-mono text-xs font-bold text-slate-500">
                            {item.bookingId}
                          </span>
                          <h3 className="mt-0.5 text-base font-bold text-[#0F172A]">
                            {item.fullName}
                          </h3>
                          <p className="text-xs text-slate-600">
                            {item.whatsappNumber}
                            {item.company ? ` • ${item.company}` : ""}
                          </p>
                        </div>
                        <StatusBadge status={item.status} />
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium">
                          {item.meetingPurpose}
                        </span>
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium">
                          {item.meetingMode}
                        </span>
                        {item.hasPhoto && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 font-semibold text-[#059669]">
                            <Camera className="h-3 w-3" />
                            <span>Photo</span>
                          </span>
                        )}
                        <span>
                          {item.preferredDate || "Flexible date"}{" "}
                          {item.preferredTime
                            ? `at ${formatTimeDisplay(item.preferredTime)} IST`
                            : ""}
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-end gap-1.5 border-t border-slate-100 pt-3">
                        <button
                          type="button"
                          onClick={() => openDetailModal(item)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700"
                        >
                          Details
                        </button>
                        {item.status !== "CONFIRMED" && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleUpdateStatus(item.bookingId, "CONFIRMED")
                            }
                            className="rounded-lg bg-[#059669] px-2.5 py-1 text-xs font-semibold text-white"
                          >
                            Confirm
                          </button>
                        )}
                        {item.status !== "DECLINED" && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleUpdateStatus(item.bookingId, "DECLINED")
                            }
                            className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800"
                          >
                            Decline
                          </button>
                        )}
                        {item.status !== "CANCELLED" && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleUpdateStatus(item.bookingId, "CANCELLED")
                            }
                            className="rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700"
                          >
                            Cancel
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setDeleteTarget(item)}
                          className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </section>
      </main>

      {/* Detail Drawer / Modal */}
      {selectedAppointment && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-slate-500">
                    {selectedAppointment.bookingId}
                  </span>
                  <StatusBadge status={selectedAppointment.status} />
                </div>
                <h2 className="mt-1 text-xl font-bold text-[#0F172A]">
                  {selectedAppointment.fullName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAppointment(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <dl className="mt-5 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium text-slate-500">
                  WhatsApp Number
                </dt>
                <dd className="mt-0.5 font-semibold text-[#0F172A]">
                  {selectedAppointment.whatsappNumber}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">
                  Email Address
                </dt>
                <dd className="mt-0.5 font-semibold text-[#0F172A]">
                  {selectedAppointment.email || "-"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">
                  Company / Organization
                </dt>
                <dd className="mt-0.5 font-semibold text-[#0F172A]">
                  {selectedAppointment.company || "-"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">
                  Meeting Purpose
                </dt>
                <dd className="mt-0.5 font-semibold text-[#0F172A]">
                  {selectedAppointment.meetingPurpose}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">
                  Preferred Date & Time
                </dt>
                <dd className="mt-0.5 font-semibold text-[#0F172A]">
                  {selectedAppointment.preferredDate || "Flexible"}{" "}
                  {selectedAppointment.preferredTime
                    ? `• ${formatTimeDisplay(selectedAppointment.preferredTime)} IST`
                    : ""}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">
                  Meeting Mode
                </dt>
                <dd className="mt-0.5 font-semibold text-[#0F172A]">
                  {selectedAppointment.meetingMode}
                </dd>
              </div>
            </dl>

            <div className="mt-5 rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Meeting Agenda
              </p>
              <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-[#0F172A]">
                {selectedAppointment.meetingAgenda || "No agenda provided."}
              </p>
            </div>

            {selectedAppointment.hasPhoto && (
              <div className="mt-5 rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Camera className="h-4 w-4 text-[#059669]" />
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Captured Visitor Photo
                    </p>
                  </div>
                  {selectedAppointment.photoConsent && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#059669] ring-1 ring-emerald-200/70">
                      <ShieldCheck className="h-3 w-3" />
                      <span>Consent Verified</span>
                    </span>
                  )}
                </div>

                {photoLoadError ? (
                  <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                    Unable to load photo from private storage.
                  </p>
                ) : photoLoading || !photoBlobUrl ? (
                  <div className="mt-3 flex h-40 items-center justify-center rounded-xl border border-slate-200 bg-white text-xs text-slate-500">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#059669]" />
                    <span>Loading private photo...</span>
                  </div>
                ) : (
                  <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-white">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photoBlobUrl}
                      alt={`Live photo for ${selectedAppointment.fullName}`}
                      onError={() => setPhotoLoadError(true)}
                      className="max-h-80 w-full object-contain bg-slate-900/5"
                    />
                  </div>
                )}

                <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-slate-500">
                  {selectedAppointment.photoMimeType && (
                    <span>Type: {selectedAppointment.photoMimeType}</span>
                  )}
                  {selectedAppointment.photoSizeBytes !== null && (
                    <span>
                      Size:{" "}
                      {(selectedAppointment.photoSizeBytes / 1024).toFixed(1)} KB
                    </span>
                  )}
                  {selectedAppointment.photoCapturedAt && (
                    <span>
                      Captured:{" "}
                      {formatDateTime(selectedAppointment.photoCapturedAt)}
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Admin Notes */}
            <div className="mt-5">
              <label
                htmlFor="admin-notes"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
              >
                Internal Admin Notes
              </label>
              <textarea
                id="admin-notes"
                rows={3}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                placeholder="Private notes (never shared with visitor)..."
                className="mt-1.5 w-full rounded-xl border border-slate-200 p-3 text-sm text-[#0F172A] focus:border-[#059669] focus:outline-none focus:ring-2 focus:ring-[#059669]/20"
              />
              <div className="mt-2 flex justify-end">
                <button
                  type="button"
                  disabled={savingNotes}
                  onClick={handleSaveNotes}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {savingNotes ? "Saving..." : "Save Notes"}
                </button>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setDeleteTarget(selectedAppointment)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete Record</span>
              </button>

              <div className="flex flex-wrap items-center gap-2">
                {selectedAppointment.status !== "CANCELLED" && (
                  <button
                    type="button"
                    disabled={busyBookingId === selectedAppointment.bookingId}
                    onClick={() =>
                      handleUpdateStatus(
                        selectedAppointment.bookingId,
                        "CANCELLED"
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                  >
                    <Ban className="h-3.5 w-3.5" />
                    <span>Cancel Meeting</span>
                  </button>
                )}

                {selectedAppointment.status !== "DECLINED" && (
                  <button
                    type="button"
                    disabled={busyBookingId === selectedAppointment.bookingId}
                    onClick={() =>
                      handleUpdateStatus(
                        selectedAppointment.bookingId,
                        "DECLINED"
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    <span>Decline</span>
                  </button>
                )}

                {selectedAppointment.status !== "CONFIRMED" && (
                  <button
                    type="button"
                    disabled={busyBookingId === selectedAppointment.bookingId}
                    onClick={() =>
                      handleUpdateStatus(
                        selectedAppointment.bookingId,
                        "CONFIRMED"
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#059669] px-4 py-2 text-xs font-semibold text-white hover:bg-[#047857]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Confirm Meeting</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-[#0F172A]">
              Delete Appointment Record?
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              This will permanently remove{" "}
              <span className="font-mono font-semibold text-[#0F172A]">
                {deleteTarget.bookingId}
              </span>{" "}
              ({deleteTarget.fullName}) from the database. This action cannot be
              undone.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyBookingId === deleteTarget.bookingId}
                onClick={handleConfirmDelete}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {busyBookingId === deleteTarget.bookingId
                  ? "Deleting..."
                  : "Delete Permanently"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
