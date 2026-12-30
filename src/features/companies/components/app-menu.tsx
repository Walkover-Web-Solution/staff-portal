"use client";

import { CalendarClock, CircleUserRound, Copy } from "lucide-react";
import { useId, useState } from "react";

import { SoonBadge } from "@/components/shared/soon-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { BrandConfig } from "@/config/brand";
import { TEST_IDS } from "@/constants/test-ids";
import { LogoutButton } from "@/features/auth/components/logout-button";
import { useOutbox } from "@/features/claims/outbox";
import { ThemePicker } from "@/features/preferences/components/theme-picker";
import { useCopy } from "@/lib/use-copy";
import { formatMessage, messages } from "@/messages";

import { useSession } from "../hooks";

export type MenuBrand = Pick<BrandConfig, "calendlyUrl" | "salesEmail" | "supportEmail">;

/** The mobile app's side menu (F10): who you are, help and log out. Switching is in SideMenu. */
export function AppMenu({ brand }: { brand: MenuBrand }) {
  const text = messages.menu;
  const contactId = useId();
  const [open, setOpen] = useState(false);
  // Asked for only once the menu is open; by then the page has usually loaded it already.
  const { data: session } = useSession({ enabled: open });
  const waiting = useOutbox(session?.user.uniqueName).length;
  const copy = useCopy();
  const emails = [
    { kind: "sales", label: text.sales, email: brand.salesEmail },
    { kind: "support", label: text.support, email: brand.supportEmail },
  ].filter(({ email }) => email);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" data-testid={TEST_IDS.menuButton} className="min-h-touch">
          <CircleUserRound aria-hidden />
          {text.open}
        </Button>
      </DialogTrigger>
      <DialogContent data-testid={TEST_IDS.menu} className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{text.title}</DialogTitle>
          <DialogDescription>{text.hint}</DialogDescription>
        </DialogHeader>
        {session ? (
          <div data-testid={TEST_IDS.menuUser} className="rounded-lg bg-muted px-4 py-3">
            <p className="font-medium break-words">{session.user.name}</p>
            <p className="text-sm break-all text-foreground/70">{session.user.email}</p>
          </div>
        ) : null}
        {brand.calendlyUrl ? (
          <Button asChild variant="ghost" className="min-h-touch justify-start">
            <a
              href={brand.calendlyUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-testid={TEST_IDS.menuScheduleMeeting}
            >
              <CalendarClock aria-hidden />
              {text.scheduleMeeting}
              <span className="sr-only">({text.opensInNewTab})</span>
            </a>
          </Button>
        ) : null}
        {emails.length > 0 ? (
          <section aria-labelledby={contactId}>
            <h3 id={contactId} className="text-sm font-medium">
              {text.contactTitle}
            </h3>
            <ul className="mt-1 flex flex-col">
              {emails.map(({ kind, label, email }) => (
                <li key={kind} className="flex items-center justify-between gap-2">
                  <span className="min-w-0 text-sm">
                    {label}:{" "}
                    <a
                      href={`mailto:${email}`}
                      data-testid={TEST_IDS.menuEmail(kind)}
                      className="break-all underline underline-offset-2"
                    >
                      {email}
                    </a>
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    data-testid={TEST_IDS.menuEmailCopy(kind)}
                    aria-label={formatMessage(text.copyEmail, { email })}
                    className="size-touch shrink-0"
                    onClick={() => void copy(email)}
                  >
                    <Copy aria-hidden />
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        <div data-testid={TEST_IDS.plannedAlerts}>
          <p className="flex items-center gap-3 text-sm font-medium">
            {messages.plannedPage.alerts}
            <SoonBadge />
          </p>
          <p className="mt-1 text-sm text-muted-foreground">{messages.plannedPage.alertsHint}</p>
        </div>
        <ThemePicker />
        <div className="border-t pt-2">
          <LogoutButton unsent={waiting} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
