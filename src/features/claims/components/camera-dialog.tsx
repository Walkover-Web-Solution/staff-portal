"use client";

import { Camera } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { APP_CONFIG } from "@/config/app";
import { TEST_IDS } from "@/constants/test-ids";
import { messages } from "@/messages";

type CameraDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPhoto: (photo: File) => void;
};

/**
 * The camera, for devices where the browser has no camera of its own to hand
 * the photo over (laptops and desktops). Phones use their own camera app.
 */
export function CameraDialog({ open, onOpenChange, onPhoto }: CameraDialogProps) {
  const text = messages.newClaim;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-testid={TEST_IDS.cameraDialog} className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{text.cameraTitle}</DialogTitle>
          <DialogDescription>{text.cameraHint}</DialogDescription>
        </DialogHeader>
        {/* Mounted only while open, so the camera is on only while it is needed. */}
        <CameraView
          onPhoto={(photo) => {
            onPhoto(photo);
            onOpenChange(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

const VIEW = { starting: "starting", ready: "ready", failed: "failed" } as const;

function CameraView({ onPhoto }: { onPhoto: (photo: File) => void }) {
  const text = messages.newClaim;
  const video = useRef<HTMLVideoElement>(null);
  const captureButton = useRef<HTMLButtonElement>(null);
  const [view, setView] = useState<(typeof VIEW)[keyof typeof VIEW]>(VIEW.starting);

  useEffect(() => {
    const { cameraIdealWidth: width, cameraIdealHeight: height } = APP_CONFIG.receipts;
    let stream: MediaStream | null = null;
    let closed = false;
    const stop = (media: MediaStream | null) => media?.getTracks().forEach((track) => track.stop());
    navigator.mediaDevices
      .getUserMedia({
        audio: false,
        // The back camera where there is one: it is the one pointed at a receipt.
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: width },
          height: { ideal: height },
        },
      })
      .then(async (media) => {
        if (closed || !video.current) return stop(media);
        stream = media;
        video.current.srcObject = media;
        await video.current.play().catch(() => undefined);
        setView(VIEW.ready);
      })
      .catch(() => {
        if (!closed) setView(VIEW.failed);
      });
    return () => {
      closed = true;
      stop(stream);
    };
  }, []);

  // Once the picture is live, Space or Enter takes the photo.
  useEffect(() => {
    if (view === VIEW.ready) captureButton.current?.focus();
  }, [view]);

  const capture = () => {
    const frame = video.current;
    if (!frame?.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = frame.videoWidth;
    canvas.height = frame.videoHeight;
    canvas.getContext("2d")?.drawImage(frame, 0, 0);
    canvas.toBlob(
      (blob) => {
        if (blob) onPhoto(new File([blob], `photo-${Date.now()}.jpg`, { type: blob.type }));
      },
      "image/jpeg",
      APP_CONFIG.receipts.cameraQuality,
    );
  };

  if (view === VIEW.failed) {
    return (
      <p role="alert" className="text-sm text-destructive">
        {text.cameraFailed}
      </p>
    );
  }
  return (
    <>
      <div className="relative overflow-hidden rounded-lg bg-black">
        {/* A live picture of the camera; there is nothing to caption. */}
        <video ref={video} playsInline muted className="aspect-video w-full object-contain" />
        {view === VIEW.starting ? (
          <p
            role="status"
            className="absolute inset-0 flex items-center justify-center text-sm text-white"
          >
            {text.cameraStarting}
          </p>
        ) : null}
      </div>
      <Button
        ref={captureButton}
        type="button"
        data-testid={TEST_IDS.cameraCapture}
        className="min-h-touch"
        disabled={view !== VIEW.ready}
        onClick={capture}
      >
        <Camera aria-hidden />
        {text.cameraCapture}
      </Button>
    </>
  );
}
