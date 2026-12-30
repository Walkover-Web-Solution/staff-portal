"use client";

import { Download, Share } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { TEST_IDS } from "@/constants/test-ids";
import { INSTALL_STATE, useInstall } from "@/lib/pwa/install";
import { formatMessage, messages } from "@/messages";

/**
 * "Install app". Shown only in a browser tab that can install; gone once the
 * app is installed or opened from the home screen.
 */
export function InstallButton({ appName }: { appName: string }) {
  const text = messages.install;
  const { state, install } = useInstall();
  const [helpOpen, setHelpOpen] = useState(false);
  if (state === INSTALL_STATE.hidden) return null;

  const onClick = async () => {
    if (state === INSTALL_STATE.manual) setHelpOpen(true);
    else if (await install()) toast.success(text.done);
  };
  return (
    <>
      <Button
        variant="outline"
        data-testid={TEST_IDS.installButton}
        className="min-h-touch text-foreground"
        onClick={() => void onClick()}
      >
        <Download aria-hidden />
        {text.button}
      </Button>
      <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
        <DialogContent data-testid={TEST_IDS.installDialog}>
          <DialogHeader>
            <DialogTitle>{formatMessage(text.title, { appName })}</DialogTitle>
            <DialogDescription>{text.hint}</DialogDescription>
          </DialogHeader>
          <p className="flex items-start gap-3 rounded-lg bg-muted px-4 py-3 text-sm">
            <Share aria-hidden className="mt-0.5 size-4 shrink-0" />
            {text.iosSteps}
          </p>
        </DialogContent>
      </Dialog>
    </>
  );
}
