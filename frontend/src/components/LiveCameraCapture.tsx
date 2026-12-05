"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  CheckCircle2,
  Loader2,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";

interface LiveCameraCaptureProps {
  enabled: boolean;
  previewUrl: string | null;
  consent: boolean;
  errorMessage?: string;
  onCapture: (blob: Blob, previewDataUrl: string) => void;
  onRemove: () => void;
  onConsentChange: (consent: boolean) => void;
}

const MAX_DIMENSION = 1280;

function getFriendlyCameraError(err: unknown): string {
  if (err instanceof DOMException) {
    switch (err.name) {
      case "NotAllowedError":
      case "PermissionDeniedError":
        return "Camera permission was denied. Please allow camera access in your browser settings or continue booking without a photo.";
      case "NotFoundError":
      case "DevicesNotFoundError":
        return "No camera device was found on this device. You can still submit your appointment without a photo.";
      case "NotReadableError":
      case "TrackStartError":
        return "Camera is currently in use by another app. Close the other app and try again.";
      case "SecurityError":
        return "Camera access requires a secure HTTPS connection (or localhost).";
      default:
        return err.message || "Unable to access camera on this browser.";
    }
  }
  return "Unable to start camera preview. You can continue booking without a photo.";
}

export function LiveCameraCapture({
  enabled,
  previewUrl,
  consent,
  errorMessage,
  onCapture,
  onRemove,
  onConsentChange,
}: LiveCameraCaptureProps) {
  const [cameraState, setCameraState] = useState<
    "idle" | "requesting" | "streaming"
  >("idle");
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [cameraError, setCameraError] = useState("");

  const streamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const stopCameraStream = useCallback(() => {
    const activeStream = streamRef.current;
    if (activeStream) {
      for (const track of activeStream.getTracks()) {
        try {
          track.stop();
        } catch {
          // Ignore track stop errors
        }
      }
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setCameraState("idle");
  }, []);

  // Attach active MediaStream once the <video> element renders
  useEffect(() => {
    const videoEl = videoRef.current;
    const stream = streamRef.current;
    if (cameraState === "streaming" && videoEl && stream) {
      videoEl.srcObject = stream;
      videoEl.play().catch(() => undefined);
    }
  }, [cameraState]);

  // Stop camera tracks immediately on unmount, tab hide, or page leave
  useEffect(() => {
    function handleVisibilityChange() {
      if (document.visibilityState === "hidden") {
        stopCameraStream();
      }
    }

    window.addEventListener("pagehide", stopCameraStream);
    window.addEventListener("beforeunload", stopCameraStream);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("pagehide", stopCameraStream);
      window.removeEventListener("beforeunload", stopCameraStream);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      stopCameraStream();
    };
  }, [stopCameraStream]);

  // Stop stream immediately if admin setting disables camera
  useEffect(() => {
    if (!enabled) {
      stopCameraStream();
    }
  }, [enabled, stopCameraStream]);

  if (!enabled) {
    return null;
  }

  async function startCamera(targetFacing: "user" | "environment" = facingMode) {
    setCameraError("");

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== "function"
    ) {
      setCameraError(
        "Live camera capture is not supported in this browser or requires HTTPS."
      );
      return;
    }

    stopCameraStream();
    setCameraState("requesting");

    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: targetFacing },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
      } catch (constraintErr) {
        if (
          constraintErr instanceof DOMException &&
          constraintErr.name === "OverconstrainedError"
        ) {
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        } else {
          throw constraintErr;
        }
      }

      streamRef.current = stream;
      setCameraState("streaming");
    } catch (err) {
      stopCameraStream();
      setCameraError(getFriendlyCameraError(err));
    }
  }

  async function handleSwitchCamera() {
    const nextFacing = facingMode === "user" ? "environment" : "user";
    setFacingMode(nextFacing);
    await startCamera(nextFacing);
  }

  function handleCapturePhoto() {
    const videoEl = videoRef.current;
    if (!videoEl || videoEl.videoWidth === 0 || videoEl.videoHeight === 0) {
      setCameraError("Camera preview is still loading. Please wait a second.");
      return;
    }

    const srcWidth = videoEl.videoWidth;
    const srcHeight = videoEl.videoHeight;
    const scale = Math.min(1, MAX_DIMENSION / Math.max(srcWidth, srcHeight));
    const outWidth = Math.round(srcWidth * scale);
    const outHeight = Math.round(srcHeight * scale);

    const canvas = document.createElement("canvas");
    canvas.width = outWidth;
    canvas.height = outHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setCameraError("Unable to process captured image frame.");
      stopCameraStream();
      return;
    }

    ctx.drawImage(videoEl, 0, 0, outWidth, outHeight);
    const previewDataUrl = canvas.toDataURL("image/jpeg", 0.85);

    canvas.toBlob(
      (blob) => {
        // Stop all camera tracks immediately after capture
        stopCameraStream();

        if (!blob) {
          setCameraError("Failed to capture image. Please try again.");
          return;
        }
        onCapture(blob, previewDataUrl);
      },
      "image/jpeg",
      0.85
    );
  }

  function handleRetake() {
    onRemove();
    void startCamera(facingMode);
  }

  function handleRemove() {
    stopCameraStream();
    setCameraError("");
    onRemove();
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="flex items-center gap-1.5 text-sm font-semibold text-[#0F172A]">
            <Camera className="h-4 w-4 text-[#059669]" />
            <span>
              Live Photo{" "}
              <span className="text-xs font-normal text-slate-400">
                (optional)
              </span>
            </span>
          </span>
          <p className="mt-0.5 text-xs text-slate-500">
            Optionally take a live photo to attach to your meeting request.
          </p>
        </div>

        {cameraState === "idle" && !previewUrl && (
          <button
            type="button"
            onClick={() => void startCamera()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#059669] shadow-2xs transition hover:border-emerald-300 hover:bg-emerald-50"
          >
            <Camera className="h-3.5 w-3.5" />
            <span>Take Live Photo</span>
          </button>
        )}
      </div>

      {cameraError && (
        <div
          role="alert"
          className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800"
        >
          {cameraError}
        </div>
      )}

      {errorMessage && (
        <p className="mt-2 text-xs font-medium text-red-600">{errorMessage}</p>
      )}

      {cameraState === "requesting" && (
        <div className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-10 text-xs font-medium text-slate-600">
          <Loader2 className="h-4 w-4 animate-spin text-[#059669]" />
          <span>Requesting browser camera permission...</span>
        </div>
      )}

      {cameraState === "streaming" && (
        <div className="mt-4 space-y-3">
          <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-[#0F172A]">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="aspect-video w-full object-cover"
            />
            <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-slate-900/75 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              <span>Live Preview</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCapturePhoto}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#059669] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#047857]"
              >
                <Camera className="h-3.5 w-3.5" />
                <span>Capture Photo</span>
              </button>

              <button
                type="button"
                onClick={() => void handleSwitchCamera()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Switch Camera</span>
              </button>
            </div>

            <button
              type="button"
              onClick={stopCameraStream}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100"
            >
              <X className="h-3.5 w-3.5" />
              <span>Cancel</span>
            </button>
          </div>
        </div>
      )}

      {previewUrl && cameraState === "idle" && (
        <div className="mt-4 space-y-3">
          <div className="relative overflow-hidden rounded-xl border border-emerald-200 bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt="Captured visitor photo preview"
              className="max-h-72 w-full object-contain bg-slate-900/5"
            />
            <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-emerald-600/90 px-2.5 py-1 text-[11px] font-semibold text-white">
              <CheckCircle2 className="h-3 w-3" />
              <span>Photo Captured</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRetake}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Retake</span>
            </button>

            <button
              type="button"
              onClick={handleRemove}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Remove Photo</span>
            </button>
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => onConsentChange(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#059669] focus:ring-[#059669]"
            />
            <span>
              <span className="inline-flex items-center gap-1 font-semibold text-[#0F172A]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#059669]" />
                <span>Explicit Upload Consent:</span>
              </span>{" "}
              I consent to attaching and storing this captured photo privately
              with my appointment request for admin review.
            </span>
          </label>
        </div>
      )}
    </div>
  );
}
