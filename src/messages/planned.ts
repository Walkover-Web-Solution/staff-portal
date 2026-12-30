import type { PlannedFeature } from "@/constants/planned";

/** A field of a planned form. `wide` ones take the whole row. */
export type PlannedField = { label: string; hint: string; wide?: boolean };

export type PlannedText = {
  name: string;
  hint: string;
  /** What a person will be able to do. */
  points: readonly string[];
  /** The steps a request will go through, first to last. */
  stages?: readonly string[];
  fields?: readonly PlannedField[];
  /** Headings of the table: the lines of a form, or the rows of a list. */
  columns?: readonly string[];
  /** Said where the rows of a list will be. */
  empty?: string;
  /** Figures at the top. They stay blank until they are real. */
  figures?: readonly string[];
};

const LINES = ["Item or service", "Quantity", "Rate", "GST", "Amount"] as const;
const FILE: PlannedField = { label: "Attachment", hint: "PDF or photo", wide: true };
const NOTE: PlannedField = {
  label: "Note (optional)",
  hint: "Anything the approver should know",
  wide: true,
};

export const planned: Record<PlannedFeature, PlannedText> = {
  invoice: {
    name: "Invoice",
    hint: "Bill a customer for goods or services.",
    points: [
      "Raise an invoice with only the details needed.",
      "GST and the total are worked out for you.",
      "It reaches the books only after it is approved in Giddh.",
      "See when it is paid.",
    ],
    stages: ["Raised", "Approved", "In Giddh books", "Paid"],
    fields: [
      { label: "Customer", hint: "Choose a customer" },
      { label: "Invoice date", hint: "Today" },
      { label: "Due date", hint: "Choose a date" },
      { label: "GST number", hint: "Filled in from the customer" },
      FILE,
      NOTE,
    ],
    columns: LINES,
  },
  bill: {
    name: "Bill",
    hint: "Send a bill that the company has to pay.",
    points: [
      "Upload the bill and have the form filled in from it.",
      "Get a warning when the same bill number was already sent.",
      "Follow it from approval to payment.",
      "Correct a rejected bill without typing it again.",
    ],
    stages: ["Submitted", "Approved", "In Giddh books", "Paid"],
    fields: [
      { label: "Vendor", hint: "Choose a vendor" },
      { label: "Bill number", hint: "As printed on the bill" },
      { label: "Bill date", hint: "Choose a date" },
      { label: "Due date", hint: "Choose a date" },
      { ...FILE, label: "Copy of the bill" },
      NOTE,
    ],
    columns: LINES,
  },
  proforma: {
    name: "Proforma",
    hint: "Share a price before the final invoice.",
    points: [
      "Send a price with the date it is valid until.",
      "See whether it was accepted or declined.",
      "Turn an accepted proforma into an invoice.",
    ],
    stages: ["Sent", "Accepted", "Invoice made"],
    fields: [
      { label: "Customer", hint: "Choose a customer" },
      { label: "Date", hint: "Today" },
      { label: "Valid until", hint: "Choose a date" },
      { label: "GST number", hint: "Filled in from the customer" },
      NOTE,
    ],
    columns: LINES,
  },
  inventory: {
    name: "Inventory request",
    hint: "Ask the head office, a warehouse or another branch for stock.",
    points: [
      "Ask for several items in one request.",
      "See the quantity approved, when it differs from what you asked for.",
      "Know when the stock is sent.",
      "Confirm what you received, and report anything missing.",
    ],
    stages: ["Requested", "Approved", "Sent", "Received"],
    fields: [
      { label: "Ask from", hint: "Choose a warehouse or branch" },
      { label: "Needed by", hint: "Choose a date" },
      NOTE,
    ],
    columns: ["Item", "In stock with you", "Quantity needed", "Unit"],
  },
  advance: {
    name: "Cash advance",
    hint: "Ask for money before you spend it.",
    points: [
      "Ask for an amount with the reason and the date.",
      "Settle it with your expenses and receipts.",
      "See how much is still to be settled or returned.",
    ],
    stages: ["Requested", "Approved", "Paid to you", "Settled"],
    fields: [
      { label: "Amount", hint: "0.00" },
      { label: "Needed by", hint: "Choose a date" },
      { label: "Reason", hint: "What it is for", wide: true },
    ],
  },
  payments: {
    name: "Payments",
    hint: "See what was paid for your bills and invoices.",
    points: [
      "Know whether each one is unpaid, part paid or paid.",
      "See the payment date and reference.",
      "Download a statement for any period.",
    ],
    figures: ["Unpaid", "Part paid", "Paid"],
    columns: ["Document", "Due date", "Amount", "Paid", "Status", "Reference"],
    empty: "Your payments will be listed here.",
  },
  deliveries: {
    name: "Stock deliveries",
    hint: "Follow the stock you asked for until it reaches you.",
    points: [
      "Compare what you asked for, what was sent and what arrived.",
      "Confirm a delivery when you receive it.",
      "Report missing or damaged items.",
    ],
    stages: ["Approved", "Sent", "On the way", "Received"],
    columns: ["Request", "From", "Asked", "Sent", "Received", "Status"],
    empty: "Your deliveries will be listed here.",
  },
  balance: {
    name: "Petty cash",
    hint: "Know how much cash you should have in hand.",
    points: [
      "See the money received, spent and left.",
      "Include requests that are still waiting for approval.",
      "Ask for more cash when it runs low.",
    ],
    figures: ["Received", "Spent", "Waiting for approval", "Left with you"],
    columns: ["Date", "Details", "Received", "Spent", "Balance"],
    empty: "Your cash movements will be listed here.",
  },
  recurring: {
    name: "Recurring",
    hint: "Have regular requests, such as rent, prepared for you.",
    points: [
      "Choose a request and how often it repeats.",
      "Check the draft before it is sent.",
      "Pause or stop it at any time.",
    ],
    columns: ["Request", "Amount", "Repeats", "Next date", "Status"],
    empty: "Your recurring requests will be listed here.",
  },
};

/** Texts around the planned parts. */
export const plannedPage = {
  title: "Coming soon",
  soon: "Coming soon",
  notYet: "This is how it will look. It does not work yet.",
  pointsTitle: "What you will be able to do",
  stagesTitle: "How it will move",
  formTitle: "The form",
  listTitle: "The list",
  itemsTitle: "Items",
  blank: "–",
  back: "Back to requests",
  comments: "Comments",
  commentsHint: "Ask or answer a question about this request without rejecting it.",
  commentsPlaceholder: "Write a comment",
  withdraw: "Withdraw",
  withdrawHint: "Take back a request before it is checked.",
  scan: "Fill in from a photo of the bill",
  alerts: "Email alerts",
  alertsHint: "When a request is approved, rejected or waiting too long.",
} as const;
