"use client";

import { toast } from "sonner";

import { messages } from "@/messages";

/** Copies text and says whether it worked. */
export function useCopy() {
  return async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(messages.common.copied);
    } catch {
      toast.error(messages.common.copyFailed);
    }
  };
}
