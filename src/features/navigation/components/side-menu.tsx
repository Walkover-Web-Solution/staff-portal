"use client";

import { List, PanelLeft } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useId, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { SoonBadge } from "@/components/shared/soon-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/constants/routes";
import { TEST_IDS } from "@/constants/test-ids";
import { useClaimToOpen } from "@/features/claims/draft";
import {
  CurrentWorkspace,
  WorkspacePanel,
} from "@/features/companies/components/workspace-switcher";
import { useSession } from "@/features/companies/hooks";
import { needsBranch } from "@/features/companies/schema";
import { rovingKeyDown, ROVING_ITEM } from "@/lib/keyboard/roving";
import { useHydrated } from "@/lib/use-hydrated";
import { cn } from "@/lib/utils";
import { messages } from "@/messages";

import { FOLLOW_OPTIONS, type MenuOption, RAISE_OPTIONS } from "../raise-options";

const ROW = "flex min-h-touch w-full items-center gap-3 rounded-lg px-3 text-sm font-medium";

/** The menu beside every page on a wide screen: whose books, the list, and what to raise. */
export function SideMenu({ onLeave }: { onLeave?: () => void }) {
  const hydrated = useHydrated();
  // The page asks for the session; the menu only shows it, so both render alike at first.
  const { data } = useSession({ enabled: false });
  const session = hydrated ? data : undefined;
  const company = session?.company;
  const switchButton = useRef<HTMLButtonElement>(null);
  // Remembers which company the panel was opened for, so choosing another one closes it.
  const current = `${company?.uniqueName}/${session?.branch?.uniqueName}`;
  const [openFor, setOpenFor] = useState<string | null>(null);
  const open = openFor === current;
  const close = () => {
    // The button takes the keyboard back only once it is no longer covered.
    flushSync(() => setOpenFor(null));
    switchButton.current?.focus();
  };
  return (
    <div
      data-testid={TEST_IDS.sideMenu}
      className="relative h-[calc(100dvh-3.75rem)] overflow-hidden"
    >
      <div inert={open} className="flex h-full flex-col overflow-y-auto">
        {company ? (
          <CurrentWorkspace
            company={company}
            branch={session.branch}
            open={open}
            onOpen={() => setOpenFor(current)}
            buttonRef={switchButton}
          />
        ) : (
          <div aria-hidden className="border-b border-sidebar-border bg-muted px-6 py-5">
            <Skeleton className="h-6 w-36" />
          </div>
        )}
        <Pages
          scope={{ company: company?.uniqueName ?? "", branch: session?.branch?.uniqueName ?? "" }}
          ready={Boolean(company && (!needsBranch(company) || session?.branch))}
          onLeave={onLeave}
        />
      </div>
      {company && open ? (
        <WorkspacePanel
          company={company}
          branch={session.branch}
          onClose={close}
          onChosen={onLeave}
        />
      ) : null}
    </div>
  );
}

type PagesProps = {
  scope: { company: string; branch: string };
  /** False until a company, and a branch where one is needed, are chosen. */
  ready: boolean;
  onLeave?: () => void;
};

function Pages({ scope, ready, onLeave }: PagesProps) {
  const pathname = usePathname();
  const { type, hasDraft } = useClaimToOpen(scope);
  const isNew = pathname.startsWith(`${ROUTES.chooseClaimType}/`);
  const isList = pathname === ROUTES.pettyCash || pathname === ROUTES.claimDetails;
  const text = messages.sideMenu;
  return (
    <nav
      aria-label={text.title}
      className="flex flex-col gap-0.5 p-3"
      onKeyDown={rovingKeyDown("vertical")}
    >
      <PageLink
        href={ROUTES.pettyCash}
        current={isList}
        testId={TEST_IDS.sideList}
        onLeave={onLeave}
      >
        <List aria-hidden className="size-5 shrink-0" />
        {text.requests}
      </PageLink>
      <Group title={text.raise}>
        {RAISE_OPTIONS.map((option) =>
          option.planned ? (
            <PlannedLink key={option.name} option={option} onLeave={onLeave} />
          ) : (
            <li key={option.name}>
              <PageLink
                href={ROUTES.newClaim(type)}
                current={isNew}
                testId={TEST_IDS.raiseClaim}
                onLeave={onLeave}
              >
                <option.icon aria-hidden className="size-5 shrink-0" />
                <span className="flex-1">{option.name}</span>
                {ready && hasDraft ? <span className="font-normal">{text.draft}</span> : null}
              </PageLink>
            </li>
          ),
        )}
      </Group>
      <Group title={text.follow}>
        {FOLLOW_OPTIONS.map((option) => (
          <PlannedLink key={option.name} option={option} onLeave={onLeave} />
        ))}
      </Group>
    </nav>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <>
      <h2 id={id} className="px-3 pt-4 pb-1 text-sm text-muted-foreground">
        {title}
      </h2>
      <ul aria-labelledby={id} className="flex flex-col gap-0.5">
        {children}
      </ul>
    </>
  );
}

/** Opens what it will look like. The badge says that it does not work yet. */
function PlannedLink({ option, onLeave }: { option: MenuOption; onLeave?: () => void }) {
  const pathname = usePathname();
  if (!option.planned) return null;
  const href = ROUTES.planned(option.planned);
  return (
    <li>
      <PageLink
        href={href}
        current={pathname === href}
        testId={TEST_IDS.plannedLink(option.planned)}
        onLeave={onLeave}
      >
        <option.icon aria-hidden className="size-5 shrink-0" />
        <span className="flex-1">{option.name}</span>
        <SoonBadge />
      </PageLink>
    </li>
  );
}

type PageLinkProps = {
  href: string;
  current: boolean;
  testId: string;
  onLeave?: () => void;
  children: ReactNode;
};

function PageLink({ href, current, testId, onLeave, children }: PageLinkProps) {
  return (
    <Link
      href={href}
      {...ROVING_ITEM}
      data-testid={testId}
      aria-current={current ? "page" : undefined}
      onClick={onLeave}
      className={cn(
        ROW,
        current
          ? "bg-sidebar-accent text-sidebar-accent-foreground"
          : "hover:bg-accent hover:text-accent-foreground",
      )}
    >
      {children}
    </Link>
  );
}

/** The same menu in a narrow window, opened from the header. */
export function SideMenuButton() {
  const text = messages.sideMenu;
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          data-testid={TEST_IDS.sideMenuButton}
          aria-label={text.open}
          className="size-touch lg:hidden"
        >
          <PanelLeft aria-hidden className="size-5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="top-0 left-0 h-dvh max-w-[min(20rem,85vw)] translate-x-0 translate-y-0 content-start gap-0 overflow-y-auto rounded-none bg-sidebar p-0 pt-[env(safe-area-inset-top)] text-base sm:max-w-80 data-open:zoom-in-100 data-open:slide-in-from-left data-closed:zoom-out-100 data-closed:slide-out-to-left">
        <DialogTitle className="flex min-h-15 items-center px-6">{text.title}</DialogTitle>
        <DialogDescription className="sr-only">{text.hint}</DialogDescription>
        <SideMenu onLeave={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
