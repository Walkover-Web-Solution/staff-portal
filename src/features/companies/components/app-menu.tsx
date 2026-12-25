"use client";

import { CalendarClock, Copy, Menu } from "lucide-react";
import Link from "next/link";
import { useId, useState } from "react";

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
import { ROUTES } from "@/constants/routes";
import { TEST_IDS } from "@/constants/test-ids";
import { LogoutButton } from "@/features/auth/components/logout-button";
import { useOutbox } from "@/features/claims/outbox";
import { ThemePicker } from "@/features/preferences/components/theme-picker";
import { rovingKeyDown, ROVING_ITEM } from "@/lib/keyboard/roving";
import { useCopy } from "@/lib/use-copy";
import { formatMessage, messages } from "@/messages";

import { useSession } from "../hooks";
import { needsBranch } from "../schema";

export type MenuBrand = Pick<BrandConfig, "calendlyUrl" | "salesEmail" | "supportEmail">;

/** The mobile app's side menu (F10): who you are, switching, help and log out. */
export function AppMenu({ brand }: { brand: MenuBrand }) {
  const text = messages.menu;
  const contactId = useId();
  const [open, setOpen] = useState(false);
  // Asked for only once the menu is open; by then the page has usually loaded it already.
  const { data: session } = useSession({ enabled: open });
  const waiting = useOutbox(session?.user.uniqueName).length;
  const copy = useCopy();
  const close = () => setOpen(false);
  const emails = [
    { kind: "sales", label: text.sales, email: brand.salesEmail },
    { kind: "support", label: text.support, email: brand.supportEmail },
  ].filter(({ email }) => email);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" data-testid={TEST_IDS.menuButton} className="min-h-touch">
          <Menu aria-hidden />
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
        <nav
          aria-label={text.title}
          className="flex flex-col gap-1"
          onKeyDown={rovingKeyDown("vertical")}
        >
          <Button asChild variant="ghost" className="min-h-touch justify-start">
            <Link href={ROUTES.companies} onClick={close} {...ROVING_ITEM}>
              {messages.home.switchCompany}
            </Link>
          </Button>
          {session?.company && needsBranch(session.company) ? (
            <Button asChild variant="ghost" className="min-h-touch justify-start">
              <Link href={ROUTES.branches} onClick={close} {...ROVING_ITEM}>
                {messages.home.switchBranch}
              </Link>
            </Button>
          ) : null}
          {brand.calendlyUrl ? (
            <Button asChild variant="ghost" className="min-h-touch justify-start">
              <a
                href={brand.calendlyUrl}
                target="_blank"
                rel="noopener noreferrer"
                {...ROVING_ITEM}
                data-testid={TEST_IDS.menuScheduleMeeting}
              >
                <CalendarClock aria-hidden />
                {text.scheduleMeeting}
                <span className="sr-only">({text.opensInNewTab})</span>
              </a>
            </Button>
          ) : null}
        </nav>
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
        <ThemePicker />
        <div className="border-t pt-2">
          <LogoutButton unsent={waiting} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
