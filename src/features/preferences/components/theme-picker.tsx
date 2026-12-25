"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useId } from "react";

import { TEST_IDS } from "@/constants/test-ids";
import { THEME, type Theme } from "@/constants/theme";
import { rovingKeyDown, ROVING_ITEM } from "@/lib/keyboard/roving";
import { cn } from "@/lib/utils";
import { messages } from "@/messages";

import { useTheme } from "../theme";

const ICONS = { system: Monitor, light: Sun, dark: Moon } as const satisfies Record<Theme, unknown>;

/** System, light or dark. Arrow keys move between the three; the choice is kept on this device. */
export function ThemePicker() {
  const id = useId();
  const { theme, setTheme } = useTheme();
  return (
    <section aria-labelledby={id}>
      <h3 id={id} className="text-sm font-medium">
        {messages.theme.title}
      </h3>
      <div
        role="radiogroup"
        aria-labelledby={id}
        className="mt-1 grid grid-cols-3 gap-1 rounded-lg bg-muted p-1"
        onKeyDown={rovingKeyDown("both")}
      >
        {Object.values(THEME).map((option) => {
          const Icon = ICONS[option];
          const checked = option === theme;
          return (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={checked}
              tabIndex={checked ? 0 : -1}
              {...ROVING_ITEM}
              data-testid={TEST_IDS.themeOption(option)}
              className={cn(
                "flex min-h-touch items-center justify-center gap-2 rounded-md px-2 text-sm",
                checked ? "bg-background font-medium shadow-sm" : "text-foreground/70",
              )}
              onClick={() => setTheme(option)}
              // A radio group chooses as the arrows move.
              onFocus={() => (checked ? undefined : setTheme(option))}
            >
              <Icon aria-hidden className="size-4" />
              {messages.theme.options[option]}
            </button>
          );
        })}
      </div>
    </section>
  );
}
