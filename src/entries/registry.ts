import type { EntryDefinition } from "./types";

/**
 * Registered entry types. V1 registers expense and income when the create-claim
 * feature lands (step 3). V2 adds more here.
 */
const registry = new Map<string, EntryDefinition<unknown, unknown>>();

export function registerEntry<TForm, TApiBody>(definition: EntryDefinition<TForm, TApiBody>): void {
  registry.set(definition.type, definition as EntryDefinition<unknown, unknown>);
}

export function getEntryDefinition(type: string): EntryDefinition<unknown, unknown> | undefined {
  return registry.get(type);
}

export function listEntryTypes(): string[] {
  return [...registry.keys()];
}
