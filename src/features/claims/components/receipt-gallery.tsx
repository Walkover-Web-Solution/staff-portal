"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { API_ROUTES } from "@/constants/routes";
import { TEST_IDS } from "@/constants/test-ids";
import { rovingKeyDown, ROVING_ITEM } from "@/lib/keyboard/roving";
import { formatMessage, messages } from "@/messages";

type ReceiptGalleryProps = { company: string; files: string[] };

/** Receipt thumbnails. Tapping one opens it large, with previous and next. */
export function ReceiptGallery({ company, files }: ReceiptGalleryProps) {
  const text = messages.claimDetails;
  const [open, setOpen] = useState<number | null>(null);
  const total = files.length;
  const numbers = (index: number) => ({ number: index + 1, total });
  if (total === 0) return <p className="text-sm text-muted-foreground">{text.noReceipts}</p>;

  return (
    <>
      <ul className="flex flex-wrap gap-3" onKeyDown={rovingKeyDown("both")}>
        {files.map((file, index) => (
          <li key={file}>
            <button
              type="button"
              {...ROVING_ITEM}
              data-testid={TEST_IDS.claimReceiptThumb}
              aria-label={formatMessage(text.openReceipt, numbers(index))}
              className="block size-20 scroll-mt-56 overflow-hidden rounded-lg border focus-visible:outline-2 focus-visible:outline-ring"
              onClick={() => setOpen(index)}
            >
              <ReceiptImage
                src={API_ROUTES.receiptImage(company, file)}
                alt=""
                className="size-full object-cover"
              />
            </button>
          </li>
        ))}
      </ul>
      <Dialog open={open !== null} onOpenChange={(isOpen) => !isOpen && setOpen(null)}>
        <DialogContent
          data-testid={TEST_IDS.receiptViewer}
          className="sm:max-w-2xl"
          onKeyDown={(event) => {
            if (open === null) return;
            if (event.key === "ArrowLeft" && open > 0) setOpen(open - 1);
            if (event.key === "ArrowRight" && open < total - 1) setOpen(open + 1);
          }}
        >
          <DialogTitle>{text.receipts}</DialogTitle>
          {open !== null ? (
            <>
              <DialogDescription>{formatMessage(text.receiptAlt, numbers(open))}</DialogDescription>
              <ReceiptImage
                key={files[open]}
                src={API_ROUTES.receiptImage(company, files[open] ?? "")}
                alt={formatMessage(text.receiptAlt, numbers(open))}
                className="max-h-[70dvh] w-full object-contain"
              />
              {total > 1 ? (
                <div className="flex justify-between gap-2">
                  <Button
                    variant="outline"
                    data-testid={TEST_IDS.receiptPrevious}
                    className="min-h-touch"
                    disabled={open === 0}
                    onClick={() => setOpen(open - 1)}
                  >
                    <ChevronLeft aria-hidden />
                    {text.previous}
                  </Button>
                  <Button
                    variant="outline"
                    data-testid={TEST_IDS.receiptNext}
                    className="min-h-touch"
                    disabled={open === total - 1}
                    onClick={() => setOpen(open + 1)}
                  >
                    {text.next}
                    <ChevronRight aria-hidden />
                  </Button>
                </div>
              ) : null}
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}

/** Says so in words when a receipt can't be loaded, instead of a broken picture. */
function ReceiptImage({ src, alt, className }: { src: string; alt: string; className: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span className="flex size-full items-center justify-center p-1 text-center text-xs text-muted-foreground">
        {messages.claimDetails.receiptFailed}
      </span>
    );
  }
  return (
    // Served by our own route with the session cookie, which next/image can't send.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} loading="lazy" className={className} onError={() => setFailed(true)} />
  );
}
