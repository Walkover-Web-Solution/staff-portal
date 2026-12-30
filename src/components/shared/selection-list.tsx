"use client";

import { ChevronRight, type LucideIcon, Search, X } from "lucide-react";
import { useEffect, useId, useState } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { APP_CONFIG } from "@/config/app";
import { TEST_IDS } from "@/constants/test-ids";
import { URL_PARAM } from "@/constants/url-params";
import { rovingKeyDown, ROVING_ITEM } from "@/lib/keyboard/roving";
import { readUrlParam, writeUrlParams } from "@/lib/url-state";
import { messages } from "@/messages";

export type SelectionItem = { uniqueName: string; name: string };

type SelectionListProps = {
  /** Names the list for screen readers. */
  label: string;
  items: SelectionItem[];
  /** Shown before every name. */
  icon?: LucideIcon;
  currentId?: string;
  /** Disables the list while a choice is being saved. */
  disabled?: boolean;
  onSelect: (uniqueName: string) => void;
  text: { search: string; noMatchTitle: string; noMatchHint: string };
};

const matches = (name: string, search: string) =>
  name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase());

/**
 * Tap one row to choose it: companies and branches. The search text is kept in
 * the address, so a reload keeps it. Rendered only in the browser.
 */
export function SelectionList({
  label,
  items,
  icon: Icon,
  currentId,
  disabled = false,
  onSelect,
  text,
}: SelectionListProps) {
  const id = useId();
  const [search, setSearch] = useState(() => readUrlParam(URL_PARAM.search) ?? "");
  useEffect(() => writeUrlParams({ [URL_PARAM.search]: search.trim() }), [search]);
  const visible = items.filter(({ name }) => matches(name, search));
  // A short list needs no search box.
  const searchable = items.length >= APP_CONFIG.searchFromItems || search !== "";

  return (
    <div className="flex flex-col gap-3">
      {searchable ? (
        <div className="relative">
          <label htmlFor={`${id}-search`} className="sr-only">
            {text.search}
          </label>
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id={`${id}-search`}
            type="search"
            inputMode="search"
            enterKeyHint="go"
            autoComplete="off"
            data-testid={TEST_IDS.selectionSearch}
            placeholder={text.search}
            value={search}
            className="min-h-touch pr-12 pl-9"
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => {
              // Enter opens the only match, or the first one.
              const first = visible[0];
              if (event.key === "Enter" && first && !disabled) onSelect(first.uniqueName);
              if (event.key === "ArrowDown") {
                event.preventDefault();
                document
                  .getElementById(`${id}-list`)
                  ?.querySelector<HTMLElement>("button")
                  ?.focus();
              }
            }}
          />
          {search ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={messages.common.clearSearch}
              className="absolute top-1/2 right-1 size-9 -translate-y-1/2"
              onClick={() => setSearch("")}
            >
              <X aria-hidden />
            </Button>
          ) : null}
        </div>
      ) : null}
      {visible.length === 0 ? (
        <EmptyState title={text.noMatchTitle} hint={text.noMatchHint} />
      ) : (
        <ul
          id={`${id}-list`}
          aria-label={label}
          data-testid={TEST_IDS.selectionList}
          className="divide-y rounded-lg border bg-card"
          onKeyDown={rovingKeyDown("vertical")}
        >
          {visible.map(({ uniqueName, name }) => {
            const isCurrent = uniqueName === currentId;
            return (
              <li key={uniqueName}>
                <button
                  type="button"
                  {...ROVING_ITEM}
                  data-testid={TEST_IDS.selectionItem}
                  aria-current={isCurrent ? "true" : undefined}
                  disabled={disabled}
                  onClick={() => onSelect(uniqueName)}
                  className="flex min-h-touch w-full items-center gap-3 px-4 py-3 text-left hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60"
                >
                  {Icon ? (
                    <Icon aria-hidden className="size-5 shrink-0 text-muted-foreground" />
                  ) : null}
                  <span className="min-w-0 flex-1 font-medium break-words">{name}</span>
                  {isCurrent ? (
                    <span className="text-sm text-muted-foreground">
                      {messages.companies.current}
                    </span>
                  ) : null}
                  <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
