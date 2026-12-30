"use client";

import { Camera, CloudOff, ImagePlus, ScanText, X } from "lucide-react";
import { useRef, useState } from "react";

import { SoonBadge } from "@/components/shared/soon-badge";
import { Button } from "@/components/ui/button";
import { APP_CONFIG } from "@/config/app";
import { TEST_IDS } from "@/constants/test-ids";
import { formatMessage, messages } from "@/messages";

import { RECEIPT_STATE, type useReceipts } from "../create-hooks";
import { CameraDialog } from "./camera-dialog";

const BYTES_PER_MB = 1024 * 1024;
/** A phone or tablet: its browser opens the device's own camera app for a photo field. */
const TOUCH_DEVICE_QUERY = "(pointer: coarse)";

/** Receipt photos: take one with the camera or choose from the gallery, see them, remove them. */
export function ReceiptsField({ receipts }: { receipts: ReturnType<typeof useReceipts> }) {
  const gallery = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const { maxFiles, maxBytes, acceptedMimeTypes } = APP_CONFIG.receipts;
  const text = messages.newClaim;

  const takePhoto = () => {
    const hasOwnCamera = window.matchMedia(TOUCH_DEVICE_QUERY).matches;
    if (hasOwnCamera || !navigator.mediaDevices?.getUserMedia) camera.current?.click();
    else setCameraOpen(true);
  };
  const onPicked = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = [...(event.target.files ?? [])];
    // Clear it so the same photo can be picked again after removing it.
    event.target.value = "";
    void receipts.add(files);
  };

  return (
    <fieldset>
      <legend className="text-sm font-medium">{text.receipts}</legend>
      <p className="mt-1 text-sm text-muted-foreground">
        {formatMessage(text.receiptsHint, { maxFiles, maxSize: maxBytes / BYTES_PER_MB })}
      </p>
      {receipts.items.length > 0 ? (
        <ul className="mt-2 flex flex-wrap gap-3">
          {receipts.items.map((item) => (
            <li
              key={item.id}
              data-testid={TEST_IDS.claimReceipt}
              data-state={item.state}
              className="relative"
            >
              {/* A local preview of the picked file; next/image can't load blob URLs. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.previewUrl}
                alt={item.name}
                className="size-20 rounded-lg border object-cover"
              />
              {item.state === RECEIPT_STATE.uploading ? (
                <span
                  role="status"
                  className="absolute inset-0 flex items-center justify-center rounded-lg bg-background/80 text-xs"
                >
                  <span className="sr-only">
                    {formatMessage(text.receiptUploading, { name: item.name })}
                  </span>
                  <span aria-hidden>{messages.common.loading}</span>
                </span>
              ) : null}
              {item.state === RECEIPT_STATE.waiting ? (
                <span
                  role="status"
                  className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 rounded-b-lg bg-status-pending-bg py-0.5 text-[0.625rem] font-medium text-status-pending"
                >
                  <CloudOff aria-hidden className="size-3" />
                  <span className="sr-only">
                    {formatMessage(text.receiptWaiting, { name: item.name })}
                  </span>
                  <span aria-hidden>{text.waitingLabel}</span>
                </span>
              ) : null}
              <Button
                type="button"
                variant="outline"
                size="icon"
                data-testid={TEST_IDS.claimReceiptRemove}
                aria-label={formatMessage(text.removeReceipt, { name: item.name })}
                className="absolute -top-2 -right-2 size-8 rounded-full bg-background"
                onClick={() => receipts.remove(item.id)}
              >
                <X aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
      <input
        ref={gallery}
        hidden
        type="file"
        multiple
        accept={acceptedMimeTypes.join(",")}
        data-testid={TEST_IDS.claimReceiptInput}
        onChange={onPicked}
      />
      {/* `capture` opens the back camera straight away on phones and tablets. */}
      <input
        ref={camera}
        hidden
        type="file"
        accept="image/*"
        capture="environment"
        data-testid={TEST_IDS.claimCameraInput}
        onChange={onPicked}
      />
      <div className="mt-2 grid grid-cols-2 gap-2 sm:flex">
        <Button
          type="button"
          variant="outline"
          data-testid={TEST_IDS.claimTakePhoto}
          className="min-h-touch"
          disabled={receipts.isFull}
          onClick={takePhoto}
        >
          <Camera aria-hidden />
          {text.takePhoto}
        </Button>
        <Button
          type="button"
          variant="outline"
          data-testid={TEST_IDS.claimChoosePhotos}
          className="min-h-touch"
          disabled={receipts.isFull}
          onClick={() => gallery.current?.click()}
        >
          <ImagePlus aria-hidden />
          {text.addReceipt}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled
          data-testid={TEST_IDS.plannedScan}
          className="col-span-2 min-h-touch disabled:opacity-100"
        >
          <ScanText aria-hidden />
          {messages.plannedPage.scan}
          <SoonBadge />
        </Button>
      </div>
      <CameraDialog
        open={cameraOpen}
        onOpenChange={setCameraOpen}
        onPhoto={(photo) => void receipts.add([photo])}
      />
    </fieldset>
  );
}
