import {
  Banknote,
  CreditCard,
  FileInput,
  FileText,
  HandCoins,
  type LucideIcon,
  Package,
  ReceiptText,
  Repeat,
  Truck,
  Wallet,
} from "lucide-react";

import { PLANNED, type PlannedFeature } from "@/constants/planned";
import { messages } from "@/messages";

export type MenuOption = {
  name: string;
  hint: string;
  icon: LucideIcon;
  /** Null for what works today. Anything else is shown as coming soon, never as working. */
  planned: PlannedFeature | null;
};

const planned = (feature: PlannedFeature, icon: LucideIcon): MenuOption => {
  const { name, hint } = messages.planned[feature];
  return { name, hint, icon, planned: feature };
};

/** What a person can raise, in the order every menu shows it. What works comes first. */
export const RAISE_OPTIONS: readonly MenuOption[] = [
  { ...messages.raise.claim, icon: Wallet, planned: null },
  planned(PLANNED.invoice, ReceiptText),
  planned(PLANNED.bill, FileInput),
  planned(PLANNED.proforma, FileText),
  planned(PLANNED.inventory, Package),
  planned(PLANNED.advance, HandCoins),
];

/** What a person can follow after it was raised. */
export const FOLLOW_OPTIONS: readonly MenuOption[] = [
  planned(PLANNED.payments, CreditCard),
  planned(PLANNED.deliveries, Truck),
  planned(PLANNED.balance, Banknote),
  planned(PLANNED.recurring, Repeat),
];
