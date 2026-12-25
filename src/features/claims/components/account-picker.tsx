"use client";

import { useId, useRef, useState } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { isWaitingForNetwork } from "@/components/shared/query-gate";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ClaimType } from "@/constants/claims";
import { TEST_IDS } from "@/constants/test-ids";
import { rovingKeyDown, ROVING_ITEM } from "@/lib/keyboard/roving";
import { formatMessage, messages } from "@/messages";

import { useLineItemAccounts } from "../create-hooks";
import type { Account } from "../create-schema";
import type { Workspace } from "../schema";

type PickerProps = {
  scope: Workspace;
  type: ClaimType;
  selected: Account[];
  onDone: (accounts: Account[]) => void;
};

/** Search the accounts for this claim type and tick the ones to add (F8). */
export function AccountPicker({
  open,
  onOpenChange,
  ...picker
}: PickerProps & { open: boolean; onOpenChange: (open: boolean) => void }) {
  const text = messages.accountPicker;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-testid={TEST_IDS.accountPicker}
        className="max-h-[85dvh] grid-rows-[auto_auto_minmax(0,1fr)_auto] sm:max-w-md"
      >
        <DialogHeader>
          <DialogTitle>{text.title[picker.type]}</DialogTitle>
          <DialogDescription>{text.hint}</DialogDescription>
        </DialogHeader>
        <PickerBody {...picker} />
      </DialogContent>
    </Dialog>
  );
}

/** Mounted only while the dialog is open, so each opening starts from the current selection. */
function PickerBody({ scope, type, selected, onDone }: PickerProps) {
  const id = useId();
  const text = messages.accountPicker;
  const accounts = useLineItemAccounts(scope, type);
  const list = useRef<HTMLUListElement>(null);
  const [search, setSearch] = useState("");
  const [chosen, setChosen] = useState(
    () => new Map(selected.map((account) => [account.uniqueName, account])),
  );

  const toggle = (account: Account) =>
    setChosen((current) => {
      const next = new Map(current);
      if (!next.delete(account.uniqueName)) next.set(account.uniqueName, account);
      return next;
    });

  const term = search.trim().toLowerCase();
  const visible = (accounts.data ?? []).filter((account) =>
    account.name.toLowerCase().includes(term),
  );

  return (
    <>
      <div>
        <Label htmlFor={id}>{text.search}</Label>
        <Input
          id={id}
          type="search"
          data-testid={TEST_IDS.accountSearch}
          placeholder={text.searchPlaceholder}
          className="mt-1 min-h-touch"
          autoComplete="off"
          enterKeyHint="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "ArrowDown") return;
            event.preventDefault();
            list.current?.querySelector<HTMLElement>("input")?.focus();
          }}
        />
      </div>
      <div className="min-h-0 overflow-y-auto">
        {isWaitingForNetwork(accounts) ? (
          <EmptyState
            title={messages.offline.nothingSavedTitle}
            hint={messages.newClaim.listNotSaved}
          />
        ) : accounts.isPending ? (
          <LoadingState />
        ) : !accounts.data ? (
          <ErrorState message={accounts.error?.message} onRetry={() => void accounts.refetch()} />
        ) : visible.length === 0 ? (
          <EmptyState title={text.emptyTitle} hint={text.emptyHint} />
        ) : (
          <ul
            ref={list}
            className="divide-y rounded-lg border"
            onKeyDown={rovingKeyDown("vertical")}
          >
            {visible.map((account) => (
              <li key={account.uniqueName}>
                <label className="flex min-h-touch cursor-pointer items-center gap-3 px-3 py-2 hover:bg-accent">
                  <input
                    type="checkbox"
                    {...ROVING_ITEM}
                    data-testid={TEST_IDS.accountOption}
                    className="size-5 shrink-0 accent-primary"
                    checked={chosen.has(account.uniqueName)}
                    onChange={() => toggle(account)}
                  />
                  <span className="min-w-0 break-words">{account.name}</span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="flex items-center justify-between gap-3">
        <p aria-live="polite" className="text-sm text-muted-foreground">
          {formatMessage(text.selectedCount, { count: chosen.size })}
        </p>
        <Button
          type="button"
          data-testid={TEST_IDS.accountPickerDone}
          className="min-h-touch"
          onClick={() => onDone([...chosen.values()])}
        >
          {text.done}
        </Button>
      </div>
    </>
  );
}
