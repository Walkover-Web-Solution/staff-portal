"use client";

import { Plus, Trash2 } from "lucide-react";
import { useId, useState } from "react";
import { useFieldArray, type UseFormReturn, useWatch } from "react-hook-form";

import { AmountText } from "@/components/shared/amount-text";
import { FieldError } from "@/components/shared/field-error";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ClaimType } from "@/constants/claims";
import { TEST_IDS } from "@/constants/test-ids";
import { formatMessage, messages } from "@/messages";

import type { ClaimForm } from "../create-schema";
import { type Account, totalOf } from "../create-schema";
import type { Workspace } from "../schema";
import { AccountPicker } from "./account-picker";

type LineItemsFieldProps = { form: UseFormReturn<ClaimForm>; scope: Workspace; type: ClaimType };

/** The accounts this claim is for, and an amount for each. */
export function LineItemsField({ form, scope, type }: LineItemsFieldProps) {
  const id = useId();
  const text = messages.newClaim;
  const [picking, setPicking] = useState(false);
  const { fields, replace, remove } = useFieldArray({ control: form.control, name: "items" });
  const items = useWatch({ control: form.control, name: "items" });
  const errors = form.formState.errors.items;
  const listError = errors?.message ?? errors?.root?.message;

  const choose = (accounts: Account[]) => {
    const current = form.getValues("items");
    replace(
      accounts.map(
        (account) =>
          current.find((item) => item.uniqueName === account.uniqueName) ?? {
            ...account,
            // Empty until the person types it; the form refuses to save without it.
            amount: Number.NaN,
          },
      ),
    );
    form.clearErrors("items");
    setPicking(false);
  };

  return (
    <fieldset>
      <legend className="text-sm font-medium">{text.items[type]}</legend>
      {fields.length > 0 ? (
        <ul className="mt-2 divide-y rounded-lg border">
          {fields.map((field, index) => {
            const error = errors?.[index]?.amount?.message;
            const errorId = `${id}-${field.id}-error`;
            return (
              <li key={field.id} data-testid={TEST_IDS.claimItem} className="p-3">
                <div className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 font-medium break-words">{field.name}</span>
                  <Input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    data-testid={TEST_IDS.claimItemAmount}
                    placeholder={text.amountPlaceholder}
                    aria-label={formatMessage(text.amount, { name: field.name })}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? errorId : undefined}
                    className="min-h-touch w-28 text-right tabular-nums"
                    {...form.register(`items.${index}.amount`, { valueAsNumber: true })}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    data-testid={TEST_IDS.claimItemRemove}
                    aria-label={formatMessage(text.removeItem, { name: field.name })}
                    className="size-touch shrink-0"
                    onClick={() => remove(index)}
                  >
                    <Trash2 aria-hidden />
                  </Button>
                </div>
                <FieldError id={errorId} message={error} />
              </li>
            );
          })}
        </ul>
      ) : null}
      <Button
        type="button"
        variant="outline"
        data-testid={TEST_IDS.claimAddAccounts}
        className="mt-2 min-h-touch"
        aria-describedby={listError ? `${id}-error` : undefined}
        onClick={() => setPicking(true)}
      >
        <Plus aria-hidden />
        {text.addAccounts[type]}
      </Button>
      <FieldError id={`${id}-error`} message={listError} />
      <AccountPicker
        open={picking}
        onOpenChange={setPicking}
        scope={scope}
        type={type}
        selected={items}
        onDone={choose}
      />
    </fieldset>
  );
}

/** What the claim adds up to, shown beside the button that sends it. */
export function ClaimTotal({ form }: { form: UseFormReturn<ClaimForm> }) {
  const items = useWatch({ control: form.control, name: "items" });
  return (
    <p className="flex items-center justify-between gap-4 text-lg font-semibold">
      <span>{messages.newClaim.total}</span>
      <span data-testid={TEST_IDS.claimTotal}>
        <AmountText amount={totalOf(items)} />
      </span>
    </p>
  );
}
