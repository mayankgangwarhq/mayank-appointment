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
  LayoutDashboard,
  Loader2,
  LogOut,
  MapPin,
  Menu,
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
    PENDING: "bg-amber-50 text-amber-800 ring-amber-200/80",
    CONFIRMED: "bg-emerald-50 text-[#0F766E] ring-emerald-200/80",
    DECLINED: "bg-rose-50 text-rose-700 ring-rose-200/80",
    CANCELLED: "bg-slate-100 text-slate-700 ring-slate-300/80",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 ${styles[status]}`}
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
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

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
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMobileNavOpen(false);
        setExportOpen(false);
        if (deleteTarget) {
          setDeleteTarget(null);
        } else if (selectedAppointment) {
          setSelectedAppointment(null);
        }
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [deleteTarget, selectedAppointment]);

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

  function clearAllFilters() {
    setSearch("");
    setStatusFilter("ALL");
    setDateFilter("");
  }

  const sidebarFilterItems = [
    {
      key: "ALL",
      label: "All Requests",
      count: statsLoaded ? stats.totalAppointments : null,
    },
    {
      key: "PENDING",
      label: "Pending",
      count: statsLoaded ? stats.pendingAppointments : null,
    },
    {
      key: "CONFIRMED",
      label: "Confirmed",
      count: statsLoaded ? stats.confirmedAppointments : null,
    },
    {
      key: "DECLINED",
      label: "Declined",
      count: statsLoaded ? stats.declinedAppointments : null,
    },
    {
      key: "CANCELLED",
      label: "Cancelled",
      count: statsLoaded ? (stats.cancelledAppointments ?? 0) : null,
    },
  ] as const;

  if (!authChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4 text-[#64748B]">
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-4 text-sm font-semibold text-[#0F172A] shadow-xs">
          <Loader2 className="h-4 w-4 animate-spin text-[#0F766E]" />
          <span>Verifying admin session...</span>
        </div>
      </div>
    );
  }

  const hasActiveFilters = Boolean(
    search.trim() || statusFilter !== "ALL" || dateFilter
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] lg:flex">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:justify-between lg:border-r lg:border-slate-200/80 lg:bg-white">
        <div className="p-5">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0F766E] text-sm font-extrabold text-white shadow-xs">
              MG
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[#0F172A]">
                {SITE_NAME}
              </p>
              <p className="truncate text-[11px] font-medium text-[#64748B]">
                Admin Dashboard
              </p>
            </div>
          </div>

          <div className="mt-5">
            <p className="px-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Appointments
            </p>
            <nav aria-label="Sidebar status filters" className="mt-2 space-y-1">
              {sidebarFilterItems.map((nav) => {
                const active = statusFilter === nav.key;
                return (
                  <button
                    key={nav.key}
                    type="button"
                    onClick={() => setStatusFilter(nav.key)}
                    className={`flex min-h-[40px] w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition ${
                      active
                        ? "bg-teal-50/90 text-[#0F766E] ring-1 ring-teal-200/80"
                        : "text-slate-600 hover:bg-slate-50 hover:text-[#0F172A]"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <LayoutDashboard className="h-3.5 w-3.5 opacity-75" />
                      <span>{nav.label}</span>
                    </span>
                    <span
                      className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] ${
                        active
                          ? "bg-white text-[#0F766E]"
                          : "bg-slate-100 text-[#64748B]"
                      }`}
                    >
                      {nav.count ?? "—"}
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Sidebar Bottom Account & Quick Actions */}
        <div className="border-t border-slate-100 p-4">
          <div className="rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-3">
            <p className="text-[11px] font-medium text-[#64748B]">
              Signed in as
            </p>
            <p className="mt-0.5 truncate text-xs font-bold text-[#0F172A]">
              {adminEmail}
            </p>
          </div>

          <div className="mt-3 space-y-1.5">
            <Link
              href="/"
              target="_blank"
              className="flex min-h-[40px] w-full items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <ExternalLink className="h-3.5 w-3.5 text-[#0F766E]" />
              <span>Public Booking Page</span>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="flex min-h-[40px] w-full items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Sticky Navbar (< lg) */}
        <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 backdrop-blur-md lg:hidden">
          <div className="flex items-center justify-between gap-2 px-4 py-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0F766E] text-xs font-extrabold text-white">
                MG
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[#0F172A]">
                  Admin Portal
                </p>
                <p className="truncate text-[11px] text-[#64748B]">
                  {adminEmail}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                disabled={loading}
                aria-label="Refresh appointments"
                onClick={() => {
                  void fetchAppointments();
                  void fetchCameraSetting();
                }}
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
                />
              </button>

              <button
                type="button"
                aria-expanded={mobileNavOpen}
                aria-label={mobileNavOpen ? "Close menu" : "Open admin menu"}
                onClick={() => setMobileNavOpen((prev) => !prev)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#0F172A] transition hover:bg-slate-50"
              >
                {mobileNavOpen ? (
                  <X className="h-5 w-5" />
                ) : (
                  <Menu className="h-5 w-5" />
                )}
              </button>
            </div>
          </div>

          {mobileNavOpen && (
            <div className="animate-fade-up border-t border-slate-200 bg-white px-4 pb-5 pt-3 shadow-lg">
              <p className="px-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Filter by Status
              </p>
              <div className="mt-2 space-y-1">
                {sidebarFilterItems.map((nav) => {
                  const active = statusFilter === nav.key;
                  return (
                    <button
                      key={nav.key}
                      type="button"
                      onClick={() => {
                        setStatusFilter(nav.key);
                        setMobileNavOpen(false);
                      }}
                      className={`flex min-h-[44px] w-full items-center justify-between rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                        active
                          ? "bg-teal-50 text-[#0F766E] ring-1 ring-teal-200"
                          : "text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <span>{nav.label}</span>
                      <span className="rounded-md bg-white px-2 py-0.5 font-mono text-xs text-[#64748B] ring-1 ring-slate-200/80">
                        {nav.count ?? "—"}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2 border-t border-slate-100 pt-4">
                <Link
                  href="/"
                  target="_blank"
                  onClick={() => setMobileNavOpen(false)}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-[#0F172A]"
                >
                  <ExternalLink className="h-4 w-4 text-[#0F766E]" />
                  <span>Open Booking Page</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {/* Desktop Top Workspace Bar */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-[#0F172A] sm:text-2xl">
                Appointments Overview
              </h1>
              <p className="mt-0.5 text-xs text-[#64748B] sm:text-sm">
                Live MongoDB records • IST (Asia/Kolkata)
                {stats.todayDate ? ` • Today: ${stats.todayDate}` : ""}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => {
                  void fetchAppointments();
                  void fetchCameraSetting();
                }}
                className="hidden min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] shadow-2xs transition hover:bg-slate-50 disabled:opacity-60 lg:inline-flex"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 text-[#0F766E] ${
                    loading ? "animate-spin" : ""
                  }`}
                />
                <span>Refresh</span>
              </button>

              <div className="relative w-full sm:w-auto" ref={exportMenuRef}>
                <button
                  type="button"
                  onClick={() => setExportOpen((prev) => !prev)}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#0D5E57] sm:w-auto sm:text-sm"
                >
                  <Download className="h-4 w-4" />
                  <span>Export Excel (.xlsx)</span>
                  <ChevronDown className="h-4 w-4" />
                </button>

                {exportOpen && (
                  <div className="animate-fade-up absolute right-0 z-30 mt-2 w-full min-w-[240px] rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl sm:w-64">
                    <p className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Download Real MongoDB Data
                    </p>
                    {(debouncedSearch.trim() || dateFilter) && (
                      <div className="mb-1 rounded-lg bg-teal-50 px-3 py-1.5 text-[11px] font-medium text-[#0F766E]">
                        Applies active search &amp; date filters
                      </div>
                    )}
                    {EXPORT_OPTIONS.map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => void handleDownloadExcel(opt.key)}
                        className="flex min-h-[40px] w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-semibold text-slate-700 transition hover:bg-teal-50 hover:text-[#0F766E] sm:text-sm"
                      >
                        <span>{opt.label}</span>
                        <Download className="h-3.5 w-3.5 opacity-60" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 6 Real MongoDB Metric Cards */}
          <section
            aria-label="Appointment statistics"
            className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
          >
            {[
              {
                label: "Total",
                value: stats.totalAppointments,
                filter: "ALL",
                border: "border-slate-200/90",
                text: "text-[#0F172A]",
              },
              {
                label: "Pending",
                value: stats.pendingAppointments,
                filter: "PENDING",
                border: "border-amber-200/90",
                text: "text-amber-700",
              },
              {
                label: "Confirmed",
                value: stats.confirmedAppointments,
                filter: "CONFIRMED",
                border: "border-emerald-200/90",
                text: "text-[#0F766E]",
              },
              {
                label: "Declined",
                value: stats.declinedAppointments,
                filter: "DECLINED",
                border: "border-rose-200/90",
                text: "text-rose-700",
              },
              {
                label: "Cancelled",
                value: stats.cancelledAppointments ?? 0,
                filter: "CANCELLED",
                border: "border-slate-200/90",
                text: "text-slate-700",
              },
              {
                label: "Today (IST)",
                value: stats.todayAppointments,
                filter: null,
                border: "border-teal-200/80",
                text: "text-[#0F766E]",
              },
            ].map((card) => {
              const isClickable = card.filter !== null;
              const isSelected = card.filter === statusFilter;
              return (
                <button
                  key={card.label}
                  type="button"
                  disabled={!isClickable}
                  onClick={() => {
                    if (card.filter) {
                      setStatusFilter(card.filter);
                    }
                  }}
                  className={`rounded-2xl border bg-white p-4 text-left shadow-2xs transition ${
                    card.border
                  } ${
                    isSelected
                      ? "ring-2 ring-[#0F766E]/25"
                      : isClickable
                      ? "hover:border-teal-300"
                      : "cursor-default"
                  }`}
                >
                  <p className="text-xs font-semibold text-[#64748B]">
                    {card.label}
                  </p>
                  {loading && !statsLoaded ? (
                    <div className="mt-2.5 h-7 w-12 animate-pulse rounded-md bg-slate-200" />
                  ) : (
                    <p
                      className={`mt-2 text-2xl font-extrabold tracking-tight ${card.text}`}
                    >
                      {statsLoaded ? card.value : "—"}
                    </p>
                  )}
                </button>
              );
            })}
          </section>

          {/* Live Camera ON/OFF Control Panel */}
          <section className="mt-5 flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:flex-row sm:items-center sm:p-5">
            <div className="flex items-start gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  liveCameraEnabled
                    ? "bg-teal-50 text-[#0F766E] ring-1 ring-teal-200/80"
                    : "bg-slate-100 text-slate-500"
                }`}
              >
                <Camera className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-bold text-[#0F172A]">
                    Live Camera / Photo Capture
                  </h2>
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      liveCameraEnabled
                        ? "bg-emerald-50 text-[#0F766E] ring-1 ring-emerald-200/80"
                        : "bg-slate-100 text-slate-600 ring-1 ring-slate-200"
                    }`}
                  >
                    {liveCameraEnabled ? "ON" : "OFF"}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                  {liveCameraEnabled
                    ? "Visitors can optionally take and attach a live photo with explicit consent."
                    : "Live photo capture is hidden from visitors and rejected on the backend."}
                  {!cameraPersisted ? " (Default ON)" : ""}
                </p>
                {cameraError && (
                  <p className="mt-1 text-xs font-medium text-amber-700">
                    Warning: {cameraError}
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
              className={`inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-2.5 rounded-xl border px-4 py-2 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-[#0F766E] disabled:opacity-60 sm:w-auto ${
                liveCameraEnabled
                  ? "border-teal-200 bg-teal-50/70 text-[#0F766E] hover:bg-teal-100"
                  : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
              }`}
            >
              <span
                className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                  liveCameraEnabled ? "bg-[#0F766E]" : "bg-slate-300"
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

          {/* Search & Filters Toolbar */}
          <section className="mt-5 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
              <div className="relative sm:col-span-2 lg:col-span-5">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, email, phone, or Booking ID..."
                  aria-label="Search appointments"
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2 pl-10 pr-3.5 text-sm text-[#0F172A] placeholder:text-slate-400 transition focus:border-[#0F766E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
                />
              </div>

              <div className="lg:col-span-3">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  aria-label="Filter by status"
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2 text-sm font-medium text-[#0F172A] transition focus:border-[#0F766E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="PENDING">Pending</option>
                  <option value="CONFIRMED">Confirmed</option>
                  <option value="DECLINED">Declined</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </div>

              <div className="flex items-center gap-2 lg:col-span-4">
                <input
                  type="date"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  aria-label="Filter by preferred date"
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2 text-sm text-[#0F172A] transition focus:border-[#0F766E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
                />
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    title="Clear all filters"
                    className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-[#64748B] transition hover:bg-slate-50 hover:text-[#0F172A]"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* Appointments List Container */}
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
                  className="min-h-[36px] rounded-lg border border-red-200 bg-white px-3 py-1 text-xs font-semibold text-red-700 transition hover:bg-red-100"
                >
                  Retry
                </button>
              </div>
            )}

            {loading ? (
              <div className="divide-y divide-slate-100 p-4 sm:p-5">
                {[1, 2, 3].map((row) => (
                  <div
                    key={row}
                    className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-2">
                      <div className="h-4 w-44 animate-pulse rounded bg-slate-200" />
                      <div className="h-3 w-64 animate-pulse rounded bg-slate-200/70" />
                    </div>
                    <div className="h-8 w-24 animate-pulse rounded-lg bg-slate-200/80" />
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="px-6 py-14 text-center">
                <p className="text-base font-bold text-[#0F172A]">
                  Unable to load live MongoDB records
                </p>
                <p className="mt-1 text-sm text-[#64748B]">
                  Resolve the backend or database connection issue above, then
                  click Retry.
                </p>
              </div>
            ) : appointments.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <p className="text-base font-bold text-[#0F172A]">
                  No matching appointments found
                </p>
                <p className="mt-1 text-sm text-[#64748B]">
                  {hasActiveFilters
                    ? "No records match the active search or filter criteria."
                    : "New appointment submissions from the portal will appear here."}
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
                  >
                    Reset Filters
                  </button>
                )}
              </div>
            ) : (
              <>
                {/* Desktop Table (xl+) */}
                <div className="hidden overflow-x-auto xl:block">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                        <th className="px-3.5 py-3.5">Booking ID</th>
                        <th className="px-3.5 py-3.5">Visitor</th>
                        <th className="px-3.5 py-3.5">Purpose &amp; Mode</th>
                        <th className="px-3.5 py-3.5">Preferred Schedule</th>
                        <th className="px-3.5 py-3.5">Status</th>
                        <th className="px-3.5 py-3.5 text-right">Actions</th>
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
                            <td className="px-3.5 py-4 align-top">
                              <button
                                type="button"
                                onClick={() => openDetailModal(item)}
                                className="font-mono text-xs font-bold text-[#0F172A] hover:text-[#0F766E]"
                              >
                                {item.bookingId}
                              </button>
                              <p className="mt-1 text-[11px] text-[#64748B]">
                                {formatDateTime(item.createdAt)}
                              </p>
                              {item.hasPhoto && (
                                <span className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-teal-50 px-1.5 py-0.5 text-[10px] font-semibold text-[#0F766E] ring-1 ring-teal-200/70">
                                  <Camera className="h-3 w-3" />
                                  <span>Photo</span>
                                </span>
                              )}
                            </td>

                            <td className="max-w-[210px] px-3.5 py-4 align-top">
                              <p className="truncate font-semibold text-[#0F172A]">
                                {item.fullName}
                              </p>
                              <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-600">
                                <span className="truncate">
                                  {item.whatsappNumber}
                                </span>
                                {digits && (
                                  <a
                                    href={`https://wa.me/${digits}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title="Open WhatsApp chat with visitor"
                                    aria-label={`Open WhatsApp chat with ${item.fullName}`}
                                    className="shrink-0 text-[#0F766E] hover:text-[#0D5E57]"
                                  >
                                    <MessageCircle className="h-3.5 w-3.5" />
                                  </a>
                                )}
                              </div>
                              {item.email && (
                                <p className="mt-0.5 break-all text-xs text-[#64748B]">
                                  {item.email}
                                </p>
                              )}
                              {item.company && (
                                <p className="mt-0.5 truncate text-[11px] text-slate-400">
                                  {item.company}
                                </p>
                              )}
                            </td>

                            <td className="px-3.5 py-4 align-top">
                              <p className="font-medium text-[#0F172A]">
                                {item.meetingPurpose}
                              </p>
                              <span className="mt-1 inline-flex items-center gap-1 text-xs text-[#64748B]">
                                {item.meetingMode === "Online" ? (
                                  <Globe className="h-3 w-3 text-[#0F766E]" />
                                ) : (
                                  <MapPin className="h-3 w-3 text-[#0F766E]" />
                                )}
                                <span>{item.meetingMode}</span>
                              </span>
                            </td>

                            <td className="px-3.5 py-4 align-top">
                              <div className="flex items-center gap-1.5 text-xs font-medium text-[#0F172A]">
                                <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                                <span>{item.preferredDate || "Flexible"}</span>
                              </div>
                              <div className="mt-1 flex items-center gap-1.5 text-xs text-[#64748B]">
                                <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                                <span>
                                  {item.preferredTime
                                    ? `${formatTimeDisplay(item.preferredTime)} IST`
                                    : "Flexible"}
                                </span>
                              </div>
                            </td>

                            <td className="px-3.5 py-4 align-top">
                              <StatusBadge status={item.status} />
                            </td>

                            <td className="px-3.5 py-4 text-right align-top">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => openDetailModal(item)}
                                  title="View full details"
                                  aria-label={`View details for ${item.bookingId}`}
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-100 hover:text-[#0F172A]"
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
                                    aria-label={`Confirm appointment ${item.bookingId}`}
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50/80 text-[#0F766E] transition hover:bg-emerald-100 disabled:opacity-50"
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
                                    aria-label={`Decline appointment ${item.bookingId}`}
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-amber-200 bg-amber-50/80 text-amber-700 transition hover:bg-amber-100 disabled:opacity-50"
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
                                    aria-label={`Cancel appointment ${item.bookingId}`}
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 transition hover:bg-slate-200 disabled:opacity-50"
                                  >
                                    <Ban className="h-3.5 w-3.5" />
                                  </button>
                                )}

                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => setDeleteTarget(item)}
                                  title="Delete record"
                                  aria-label={`Delete appointment ${item.bookingId}`}
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 bg-rose-50/80 text-rose-600 transition hover:bg-rose-100 disabled:opacity-50"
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

                {/* Mobile & Compact Laptop Card Layout (< xl) */}
                <div className="divide-y divide-slate-100 xl:hidden">
                  {appointments.map((item) => {
                    const isBusy = busyBookingId === item.bookingId;
                    const digits = item.whatsappNumber.replace(/\D/g, "");
                    return (
                      <div key={item.bookingId} className="p-4 sm:p-5">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <button
                              type="button"
                              onClick={() => openDetailModal(item)}
                              className="break-all text-left font-mono text-xs font-bold text-[#0F766E] hover:underline"
                            >
                              {item.bookingId}
                            </button>
                            <h3 className="mt-1 text-base font-bold text-[#0F172A]">
                              {item.fullName}
                            </h3>
                            <p className="mt-0.5 break-words text-xs text-slate-600">
                              {item.whatsappNumber}
                              {item.email ? ` • ${item.email}` : ""}
                            </p>
                            {item.company && (
                              <p className="mt-0.5 text-xs text-[#64748B]">
                                {item.company}
                              </p>
                            )}
                          </div>
                          <StatusBadge status={item.status} />
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-slate-700">
                          <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-medium">
                            {item.meetingPurpose}
                          </span>
                          <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-medium">
                            {item.meetingMode}
                          </span>
                          {item.hasPhoto && (
                            <span className="inline-flex items-center gap-1 rounded-lg bg-teal-50 px-2.5 py-1 font-semibold text-[#0F766E]">
                              <Camera className="h-3 w-3" />
                              <span>Photo</span>
                            </span>
                          )}
                          <span className="text-xs text-[#64748B]">
                            {item.preferredDate || "Flexible date"}{" "}
                            {item.preferredTime
                              ? `• ${formatTimeDisplay(item.preferredTime)} IST`
                              : ""}
                          </span>
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 sm:flex sm:flex-wrap sm:items-center">
                          <button
                            type="button"
                            onClick={() => openDetailModal(item)}
                            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#0F172A]"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>Details</span>
                          </button>

                          {digits && (
                            <a
                              href={`https://wa.me/${digits}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50/70 px-3 py-2 text-xs font-semibold text-[#0F766E]"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                              <span>WhatsApp</span>
                            </a>
                          )}

                          {item.status !== "CONFIRMED" && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                handleUpdateStatus(item.bookingId, "CONFIRMED")
                              }
                              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#0F766E] px-3 py-2 text-xs font-semibold text-white disabled:opacity-60"
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>Confirm</span>
                            </button>
                          )}

                          {item.status !== "DECLINED" && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                handleUpdateStatus(item.bookingId, "DECLINED")
                              }
                              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 disabled:opacity-60"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              <span>Decline</span>
                            </button>
                          )}

                          {item.status !== "CANCELLED" && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                handleUpdateStatus(item.bookingId, "CANCELLED")
                              }
                              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-60"
                            >
                              <Ban className="h-3.5 w-3.5" />
                              <span>Cancel</span>
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setDeleteTarget(item)}
                            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 disabled:opacity-60"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete</span>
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
      </div>

      {/* Responsive Detail Modal */}
      {selectedAppointment && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="detail-modal-title"
          className="fixed inset-0 z-40 flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
        >
          <div className="animate-fade-up flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white shadow-2xl sm:rounded-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#64748B]">
                    {selectedAppointment.bookingId}
                  </span>
                  <StatusBadge status={selectedAppointment.status} />
                </div>
                <h2
                  id="detail-modal-title"
                  className="mt-1 truncate text-lg font-bold text-[#0F172A] sm:text-xl"
                >
                  {selectedAppointment.fullName}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close appointment details"
                onClick={() => setSelectedAppointment(null)}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-[#0F172A]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
              <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-medium text-[#64748B]">
                    WhatsApp Number
                  </dt>
                  <dd className="mt-0.5 font-semibold text-[#0F172A]">
                    {selectedAppointment.whatsappNumber}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-[#64748B]">
                    Email Address
                  </dt>
                  <dd className="mt-0.5 break-all font-semibold text-[#0F172A]">
                    {selectedAppointment.email || "-"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-[#64748B]">
                    Company / Organization
                  </dt>
                  <dd className="mt-0.5 font-semibold text-[#0F172A]">
                    {selectedAppointment.company || "-"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-[#64748B]">
                    Meeting Purpose
                  </dt>
                  <dd className="mt-0.5 font-semibold text-[#0F172A]">
                    {selectedAppointment.meetingPurpose}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-[#64748B]">
                    Preferred Date &amp; Time
                  </dt>
                  <dd className="mt-0.5 font-semibold text-[#0F172A]">
                    {selectedAppointment.preferredDate || "Flexible"}{" "}
                    {selectedAppointment.preferredTime
                      ? `• ${formatTimeDisplay(selectedAppointment.preferredTime)} IST`
                      : ""}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-[#64748B]">
                    Meeting Mode
                  </dt>
                  <dd className="mt-0.5 font-semibold text-[#0F172A]">
                    {selectedAppointment.meetingMode}
                  </dd>
                </div>
              </dl>

              <div className="mt-5 rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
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
                      <Camera className="h-4 w-4 text-[#0F766E]" />
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                        Captured Visitor Photo
                      </p>
                    </div>
                    {selectedAppointment.photoConsent && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#0F766E] ring-1 ring-emerald-200/70">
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
                    <div className="mt-3 flex h-40 items-center justify-center rounded-xl border border-slate-200 bg-white text-xs text-[#64748B]">
                      <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#0F766E]" />
                      <span>Loading private photo...</span>
                    </div>
                  ) : (
                    <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-white">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photoBlobUrl}
                        alt={`Live photo for ${selectedAppointment.fullName}`}
                        onError={() => setPhotoLoadError(true)}
                        className="max-h-80 w-full bg-slate-900/5 object-contain"
                      />
                    </div>
                  )}

                  <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-[#64748B]">
                    {selectedAppointment.photoMimeType && (
                      <span>Type: {selectedAppointment.photoMimeType}</span>
                    )}
                    {selectedAppointment.photoSizeBytes !== null && (
                      <span>
                        Size:{" "}
                        {(selectedAppointment.photoSizeBytes / 1024).toFixed(1)}{" "}
                        KB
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
                  className="block text-xs font-bold uppercase tracking-wider text-[#64748B]"
                >
                  Internal Admin Notes
                </label>
                <textarea
                  id="admin-notes"
                  rows={3}
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  placeholder="Private notes (never shared with visitor)..."
                  className="mt-1.5 w-full rounded-xl border border-slate-200 p-3 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
                />
                <div className="mt-2 flex justify-end">
                  <button
                    type="button"
                    disabled={savingNotes}
                    onClick={handleSaveNotes}
                    className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] transition hover:bg-slate-50"
                  >
                    {savingNotes ? "Saving..." : "Save Notes"}
                  </button>
                </div>
              </div>
            </div>

            {/* Footer Modal Actions */}
            <div className="grid grid-cols-2 gap-2 border-t border-slate-100 bg-[#F8FAFC] px-5 py-4 sm:flex sm:flex-wrap sm:items-center sm:justify-between sm:px-6">
              <button
                type="button"
                onClick={() => setDeleteTarget(selectedAppointment)}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete Record</span>
              </button>

              <div className="contents sm:flex sm:flex-wrap sm:items-center sm:gap-2">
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
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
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
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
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
                    className="col-span-2 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D5E57]"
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
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div className="animate-fade-up w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6">
            <h3
              id="delete-modal-title"
              className="text-lg font-bold text-[#0F172A]"
            >
              Delete Appointment Record?
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
              This will permanently remove{" "}
              <span className="font-mono font-semibold text-[#0F172A]">
                {deleteTarget.bookingId}
              </span>{" "}
              ({deleteTarget.fullName}) from MongoDB Atlas. This action cannot
              be undone.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2 sm:flex sm:justify-end">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="min-h-[44px] rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyBookingId === deleteTarget.bookingId}
                onClick={handleConfirmDelete}
                className="min-h-[44px] rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {busyBookingId === deleteTarget.bookingId
                  ? "Deleting..."
                  : "Delete Permanently"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`animate-fade-up fixed bottom-4 left-4 right-4 z-50 flex items-center justify-between rounded-xl border px-4 py-3 text-sm font-medium shadow-lg sm:left-auto sm:right-6 sm:w-auto sm:min-w-[320px] ${
            toast.type === "success"
              ? "border-teal-200 bg-teal-50 text-[#0F172A]"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          <span>{toast.text}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setToast(null)}
            className="ml-4 opacity-70 hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
