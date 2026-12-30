/** Parts of the portal that are designed but cannot run yet: Giddh has no confirmed call for them. */
export const PLANNED = {
  invoice: "invoice",
  bill: "bill",
  proforma: "proforma",
  inventory: "inventory",
  advance: "advance",
  payments: "payments",
  deliveries: "deliveries",
  balance: "balance",
  recurring: "recurring",
} as const;
export type PlannedFeature = (typeof PLANNED)[keyof typeof PLANNED];

export const toPlanned = (value: string): PlannedFeature | null =>
  Object.values(PLANNED).find((feature) => feature === value) ?? null;
