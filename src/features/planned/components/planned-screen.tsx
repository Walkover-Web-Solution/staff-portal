"use client";

import { Check } from "lucide-react";
import { type ReactNode, useId } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { PlannedFeature } from "@/constants/planned";
import { TEST_IDS } from "@/constants/test-ids";
import { WorkspaceGate } from "@/features/companies/components/workspace-gate";
import { cn } from "@/lib/utils";
import { messages } from "@/messages";
import type { PlannedField } from "@/messages/planned";

/** Asks for the session like every page, so the side menu can show the company. */
export function PlannedScreen({ feature }: { feature: PlannedFeature }) {
  return <WorkspaceGate>{() => <PlannedPreview feature={feature} />}</WorkspaceGate>;
}

/**
 * What a planned part will do and how it will look. Every field is switched
 * off and every figure is blank: it must never be taken for something that works.
 */
export function PlannedPreview({ feature }: { feature: PlannedFeature }) {
  const text = messages.plannedPage;
  const { points, stages, fields, columns, empty, figures } = messages.planned[feature];
  return (
    <div
      data-testid={TEST_IDS.plannedScreen}
      className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start"
    >
      <div className="flex min-w-0 flex-col gap-4">
        <p
          role="status"
          className="rounded-lg bg-status-pending-bg px-4 py-3 text-sm font-medium text-status-pending"
        >
          {text.notYet}
        </p>
        {figures ? <Figures names={figures} /> : null}
        {fields || columns ? (
          <Card title={fields ? text.formTitle : text.listTitle}>
            {fields ? <Fields fields={fields} /> : null}
            {columns ? (
              <Columns names={columns} title={fields ? text.itemsTitle : null} empty={empty} />
            ) : null}
          </Card>
        ) : null}
      </div>
      <div className="flex flex-col gap-4">
        <Card title={text.pointsTitle}>
          <ul className="flex flex-col gap-3 text-sm">
            {points.map((point) => (
              <li key={point} className="flex gap-2">
                <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
                {point}
              </li>
            ))}
          </ul>
        </Card>
        {stages ? (
          <Card title={text.stagesTitle}>
            <ol className="flex flex-col text-sm">
              {stages.map((stage, index) => (
                <li key={stage} className="flex gap-3">
                  <span aria-hidden className="flex flex-col items-center">
                    <span className="mt-1 size-3 shrink-0 rounded-full border-2 border-primary" />
                    {index < stages.length - 1 ? <span className="w-0.5 flex-1 bg-border" /> : null}
                  </span>
                  <span className={cn(index < stages.length - 1 && "pb-4")}>{stage}</span>
                </li>
              ))}
            </ol>
          </Card>
        ) : null}
      </div>
    </div>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="rounded-lg border bg-card p-5">
      <h2 id={id} className="mb-4 font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Fields({ fields }: { fields: readonly PlannedField[] }) {
  const id = useId();
  return (
    <fieldset disabled className="grid gap-4 sm:grid-cols-2">
      {fields.map(({ label, hint, wide }) => (
        <div key={label} className={cn(wide && "sm:col-span-2")}>
          <Label htmlFor={`${id}-${label}`}>{label}</Label>
          <Input id={`${id}-${label}`} placeholder={hint} className="mt-1 min-h-touch" />
        </div>
      ))}
    </fieldset>
  );
}

function Figures({ names }: { names: readonly string[] }) {
  return (
    <dl className="flex flex-wrap gap-x-10 gap-y-4 rounded-lg border bg-card p-5">
      {names.map((name) => (
        <div key={name}>
          <dt className="text-sm text-muted-foreground">{name}</dt>
          <dd className="mt-1 text-2xl font-semibold text-muted-foreground">
            {messages.plannedPage.blank}
          </dd>
        </div>
      ))}
    </dl>
  );
}

type ColumnsProps = { names: readonly string[]; title: string | null; empty?: string };

/** Only the headings: rows would have to be made up. */
function Columns({ names, title, empty }: ColumnsProps) {
  return (
    <div className={cn(title && "mt-6")}>
      {title ? <h3 className="mb-2 text-sm font-medium">{title}</h3> : null}
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-left text-sm">
          <thead className="bg-muted">
            <tr>
              {names.map((name) => (
                <th key={name} scope="col" className="px-4 py-3 font-medium">
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className="text-muted-foreground">
              {empty ? (
                <td colSpan={names.length} className="px-4 py-8 text-center">
                  {empty}
                </td>
              ) : (
                names.map((name) => (
                  <td key={name} className="px-4 py-3">
                    {messages.plannedPage.blank}
                  </td>
                ))
              )}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
