"use client";

import { Building2, Check, ChevronRight, type LucideIcon, X } from "lucide-react";
import { type Ref, useId, useState } from "react";

import { QueryGate } from "@/components/shared/query-gate";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { APP_CONFIG } from "@/config/app";
import { TEST_IDS } from "@/constants/test-ids";
import type { PublicSession } from "@/lib/auth/session-schema";
import { rovingKeyDown, ROVING_ITEM } from "@/lib/keyboard/roving";
import { cn } from "@/lib/utils";
import { messages } from "@/messages";

import { useBranches, useCompanies, useSelectBranch, useSelectCompany } from "../hooks";
import { needsBranch } from "../schema";

type WorkspaceProps = Pick<PublicSession, "branch"> & {
  company: NonNullable<PublicSession["company"]>;
};

const switchLabel = (company: WorkspaceProps["company"]) =>
  needsBranch(company) ? messages.sideMenu.switchCompanyOrBranch : messages.home.switchCompany;

type CurrentWorkspaceProps = WorkspaceProps & {
  open: boolean;
  onOpen: () => void;
  buttonRef: Ref<HTMLButtonElement>;
};

/** The selected company, always in view at the top of the side menu. */
export function CurrentWorkspace({
  company,
  branch,
  open,
  onOpen,
  buttonRef,
}: CurrentWorkspaceProps) {
  return (
    <section
      aria-label={messages.sideMenu.company}
      className="border-b border-sidebar-border bg-muted px-6 pt-4 pb-2"
    >
      <p
        data-testid={TEST_IDS.sideCompany}
        className="flex items-start gap-2 text-lg leading-snug font-semibold"
      >
        <Building2 aria-hidden className="mt-0.5 size-5 shrink-0" />
        <span className="min-w-0 break-words">{company.name}</span>
      </p>
      {branch ? <p className="text-sm break-words opacity-85">{branch.name}</p> : null}
      <button
        ref={buttonRef}
        type="button"
        data-testid={TEST_IDS.switchCompany}
        aria-expanded={open}
        className="mt-1 flex min-h-touch w-full items-center justify-between gap-2 text-sm font-medium hover:underline"
        onClick={onOpen}
      >
        {switchLabel(company)}
        <ChevronRight aria-hidden className="size-4 shrink-0" />
      </button>
    </section>
  );
}

/** Brings the keyboard into the panel as it opens. */
const focusOnOpen = (element: HTMLElement | null) => element?.focus();

type WorkspacePanelProps = WorkspaceProps & {
  onClose: () => void;
  /** Called once another company or branch is chosen. */
  onChosen?: () => void;
};

/** The companies and branches to choose from. It slides over the side menu and covers it. */
export function WorkspacePanel({ company, branch, onClose, onChosen }: WorkspacePanelProps) {
  const titleId = useId();
  return (
    <section
      data-testid={TEST_IDS.switchPanel}
      aria-labelledby={titleId}
      className="absolute inset-0 z-10 flex flex-col bg-sidebar motion-safe:animate-in motion-safe:duration-200 motion-safe:slide-in-from-left"
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
      }}
    >
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-sidebar-border bg-muted py-2 pr-2 pl-6">
        <h2 id={titleId} className="font-semibold">
          {switchLabel(company)}
        </h2>
        <Button
          ref={focusOnOpen}
          variant="ghost"
          size="icon"
          data-testid={TEST_IDS.switchClose}
          aria-label={messages.sideMenu.closeSwitch}
          className="size-touch"
          onClick={onClose}
        >
          <X aria-hidden />
        </Button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-3 py-4">
        {needsBranch(company) ? (
          <Branches company={company.uniqueName} current={branch?.uniqueName} onChosen={onChosen} />
        ) : null}
        <Companies current={company.uniqueName} onChosen={onChosen} />
      </div>
    </section>
  );
}

/** A failed switch is already shown by the hook. The list stays open to try again. */
const nothing = () => undefined;

type ChoicesProps = { current?: string; onChosen?: () => void };

function Companies({ current, onChosen }: ChoicesProps) {
  const companies = useCompanies();
  const select = useSelectCompany();
  return (
    <QueryGate query={companies}>
      {(items) => (
        <Choices
          title={messages.sideMenu.companies}
          icon={Building2}
          search={messages.companies.search}
          noMatch={messages.companies.noMatchTitle}
          items={items}
          current={current}
          disabled={select.isPending}
          onSelect={(name) => void select.mutateAsync(name).then(onChosen, nothing)}
        />
      )}
    </QueryGate>
  );
}

function Branches({ company, current, onChosen }: ChoicesProps & { company: string }) {
  const branches = useBranches(company);
  const select = useSelectBranch();
  return (
    <QueryGate query={branches}>
      {(items) => (
        <Choices
          title={messages.sideMenu.branches}
          search={messages.branches.search}
          noMatch={messages.branches.noMatchTitle}
          items={items}
          current={current}
          disabled={select.isPending}
          onSelect={(name) => void select.mutateAsync(name).then(onChosen, nothing)}
        />
      )}
    </QueryGate>
  );
}

type ChoiceListProps = {
  title: string;
  /** Shown before every name. */
  icon?: LucideIcon;
  search: string;
  noMatch: string;
  items: { uniqueName: string; name: string }[];
  current?: string;
  disabled: boolean;
  onSelect: (uniqueName: string) => void;
};

/** A list with a search box once it is long. */
function Choices({
  title,
  icon: Icon,
  search,
  noMatch,
  items,
  current,
  disabled,
  onSelect,
}: ChoiceListProps) {
  const id = useId();
  const [term, setTerm] = useState("");
  const wanted = term.trim().toLocaleLowerCase();
  const visible = items.filter(({ name }) => name.toLocaleLowerCase().includes(wanted));
  return (
    <div>
      <h3 id={id} className="px-3 pb-1 text-sm text-muted-foreground">
        {title}
      </h3>
      {items.length >= APP_CONFIG.searchFromItems ? (
        <div className="px-3 pb-2">
          <Input
            type="search"
            aria-label={search}
            placeholder={search}
            autoComplete="off"
            value={term}
            className="min-h-touch bg-background text-foreground"
            onChange={(event) => setTerm(event.target.value)}
          />
        </div>
      ) : null}
      {visible.length === 0 ? <p className="px-3 py-2 text-sm">{noMatch}</p> : null}
      <ul
        aria-labelledby={id}
        className="flex flex-col gap-0.5"
        onKeyDown={rovingKeyDown("vertical")}
      >
        {visible.map(({ uniqueName, name }) => {
          const isCurrent = uniqueName === current;
          return (
            <li key={uniqueName}>
              <button
                type="button"
                {...ROVING_ITEM}
                data-testid={TEST_IDS.switchOption}
                aria-current={isCurrent ? "true" : undefined}
                disabled={disabled || isCurrent}
                className={cn(
                  "flex min-h-touch w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium",
                  isCurrent
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "hover:bg-accent hover:text-accent-foreground disabled:opacity-60",
                )}
                onClick={() => onSelect(uniqueName)}
              >
                {Icon ? <Icon aria-hidden className="size-4 shrink-0" /> : null}
                <span className="min-w-0 flex-1 break-words">{name}</span>
                {isCurrent ? <Check aria-hidden className="size-4 shrink-0" /> : null}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
