import type {
  BookingStatus,
  MeetingMode,
  MeetingPurpose,
} from "@/lib/constants";

export interface SerializedAppointment {
  id: string;
  bookingId: string;
  fullName: string;
  whatsappNumber: string;
  email: string;
  company: string;
  meetingPurpose: MeetingPurpose;
  preferredDate: string;
  preferredTime: string;
  meetingMode: MeetingMode;
  meetingAgenda: string;
  status: BookingStatus;
  adminNotes: string;
  hasPhoto: boolean;
  photoMimeType: string | null;
  photoSizeBytes: number | null;
  photoConsent: boolean;
  photoCapturedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardStats {
  totalAppointments: number;
  pendingAppointments: number;
  confirmedAppointments: number;
  declinedAppointments: number;
  cancelledAppointments?: number;
  todayAppointments: number;
  todayDate: string;
}

export interface PublicBookingStatusSummary {
  bookingId: string;
  status: BookingStatus;
  meetingPurpose: MeetingPurpose;
  meetingMode: MeetingMode;
  preferredDate: string;
  preferredTime: string;
  createdAt: string;
  updatedAt: string;
}

export interface LiveCameraSettingState {
  liveCameraEnabled: boolean;
  persisted: boolean;
  updatedAt: string | null;
  error?: string;
}
