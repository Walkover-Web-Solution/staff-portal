"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { ErrorState } from "@/components/shared/error-state";
import { FieldError } from "@/components/shared/field-error";
import { QueryGate } from "@/components/shared/query-gate";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import type { ClaimType } from "@/constants/claims";
import { ROUTES } from "@/constants/routes";
import { TEST_IDS } from "@/constants/test-ids";
import { WorkspaceGate } from "@/features/companies/components/workspace-gate";
import { useSession } from "@/features/companies/hooks";
import { AppError } from "@/lib/api/errors";
import { flashSuccess } from "@/lib/flash";
import { toInputDate } from "@/lib/formatters/date";
import { messages } from "@/messages";
import { APP_ERROR_CODE } from "@/types/api";

import { useCreateClaim, usePaymentModes, useReceipts } from "../create-hooks";
import { type Account, type ClaimForm, claimFormSchema } from "../create-schema";
import { claimDraft, type ClaimDraft, lastPaymentMode } from "../draft";
import { outbox } from "../outbox";
import type { Workspace } from "../schema";
import { useOutboxSync } from "../use-outbox-sync";
import { ClaimDateField } from "./claim-date-field";
import { LineItemsField } from "./line-items-field";
import { ReceiptsField } from "./receipts-field";

/** New expense or income claim (F7) for the selected company and branch. */
export function NewClaimScreen({ type }: { type: ClaimType }) {
  // Next keeps a page mounted, hidden, after you leave it. A claim that was
  // saved or discarded must not come back, so the form is replaced by a new
  // one once this page is hidden.
  const [formNumber, setFormNumber] = useState(0);
  const finished = useRef(false);
  const newForm = () => setFormNumber((current) => current + 1);
  useLayoutEffect(
    () => () => {
      if (!finished.current) return;
      finished.current = false;
      newForm();
    },
    [],
  );
  const finish = () => {
    finished.current = true;
  };
  return (
    <WorkspaceGate>
      {(scope) => (
        <PaymentModesGate
          // A claim belongs to one company and branch: its accounts exist only there.
          key={`${scope.company}/${scope.branch}/${formNumber}`}
          scope={scope}
          type={type}
          onFinished={finish}
          onStartOver={newForm}
        />
      )}
    </WorkspaceGate>
  );
}

type FormProps = {
  scope: Workspace;
  type: ClaimType;
  onFinished: () => void;
  onStartOver: () => void;
};

function PaymentModesGate(props: FormProps) {
  const paymentModes = usePaymentModes(props.scope);
  return (
    <QueryGate query={paymentModes}>
      {(modes) =>
        modes.length === 0 ? (
          <ErrorState message={messages.newClaim.paymentModesEmpty} />
        ) : (
          <NewClaimForm {...props} modes={modes} />
        )
      }
    </QueryGate>
  );
}

const isNetworkError = (error: unknown) =>
  error instanceof AppError && error.code === APP_ERROR_CODE.network;

function NewClaimForm({
  scope,
  type,
  modes,
  onFinished,
  onStartOver,
}: FormProps & { modes: Account[] }) {
  const id = useId();
  const text = messages.newClaim;
  const router = useRouter();
  const { data: session } = useSession();
  const sync = useOutboxSync();
  // What was being written last time, and the mode of payment used last, come back (D15).
  const [saved] = useState(() => {
    const store = claimDraft(scope, type);
    return {
      store,
      draft: store.read(),
      mode: lastPaymentMode(scope).read(),
      today: toInputDate(new Date()),
    };
  });
  const receipts = useReceipts(scope, saved.draft?.receipts);
  const create = useCreateClaim(onFinished);
  const known = (mode: string) => (modes.some((item) => item.uniqueName === mode) ? mode : "");
  const form = useForm<ClaimForm>({
    resolver: zodResolver(claimFormSchema),
    defaultValues: {
      date: saved.draft?.date || saved.today,
      paymentMode: known(saved.draft?.paymentMode || saved.mode),
      description: saved.draft?.description ?? "",
      items: (saved.draft?.items ?? []).map((item) => ({
        ...item,
        amount: item.amount ?? Number.NaN,
      })),
    },
  });
  const { errors, isDirty } = form.formState;

  // Every change is kept on the device until the claim is saved or discarded.
  const values = useWatch({ control: form.control });
  const draft = JSON.stringify({
    date: values.date ?? "",
    paymentMode: values.paymentMode ?? "",
    description: values.description ?? "",
    items: (values.items ?? []).map((item) => ({
      uniqueName: item.uniqueName ?? "",
      name: item.name ?? "",
      amount: Number.isFinite(item.amount) ? (item.amount ?? null) : null,
    })),
    receipts: receipts.items.flatMap(({ name, uniqueName }) =>
      uniqueName ? [{ name, uniqueName }] : [],
    ),
  } satisfies ClaimDraft);
  useEffect(() => saved.store.save(JSON.parse(draft) as ClaimDraft), [draft, saved.store]);
  const forget = () => saved.store.close();
  const leave = () => {
    forget();
    onFinished();
    router.push(ROUTES.pettyCash);
  };

  /** No connection: the claim and its photos wait on this device and go up later. */
  const keepOnDevice = async (claim: ClaimForm, paymentMode: Account) => {
    const owner = session?.user.uniqueName;
    if (!owner) return;
    try {
      await outbox.add({
        ...scope,
        owner,
        type,
        date: claim.date,
        description: claim.description,
        items: claim.items,
        paymentMode,
        receipts: receipts.items.map(({ name, uniqueName, file }) => ({ name, uniqueName, file })),
      });
    } catch {
      toast.error(text.deviceSaveFailed);
      return;
    }
    flashSuccess(text.savedOffline);
    leave();
    void sync();
  };

  const save = form.handleSubmit((claim) => {
    if (receipts.isUploading) {
      toast.error(text.receiptsUploading);
      return;
    }
    const paymentMode = modes.find((mode) => mode.uniqueName === claim.paymentMode);
    if (!paymentMode) {
      form.setError("paymentMode", { message: text.paymentModeRequired });
      return;
    }
    lastPaymentMode(scope).save(paymentMode.uniqueName);
    if (!navigator.onLine || receipts.hasWaiting) {
      void keepOnDevice(claim, paymentMode);
      return;
    }
    create.mutate(
      { ...claim, ...scope, type, paymentMode, receipts: receipts.uploaded },
      {
        onSuccess: forget,
        onError: (error) => {
          // The connection went while saving and nothing left this device.
          if (isNetworkError(error) && !navigator.onLine) void keepOnDevice(claim, paymentMode);
          else toast.error(error.message);
        },
      },
    );
  });
  const hasWork = isDirty || receipts.items.length > 0 || saved.draft !== null;
  const modeError = errors.paymentMode?.message;

  return (
    <form
      noValidate
      data-testid={TEST_IDS.claimForm}
      className="flex flex-col gap-6"
      onSubmit={save}
    >
      {saved.draft ? (
        <div
          role="status"
          data-testid={TEST_IDS.draftNotice}
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted px-4 py-2 text-sm"
        >
          <span>{text.draftRestored}</span>
          <ConfirmDialog
            title={text.discardTitle}
            description={text.discardBody}
            confirmLabel={text.startOver}
            destructive
            onConfirm={() => {
              forget();
              onStartOver();
            }}
            trigger={
              <Button
                type="button"
                variant="outline"
                data-testid={TEST_IDS.claimStartOver}
                className="min-h-touch bg-background"
              >
                {text.startOver}
              </Button>
            }
          />
        </div>
      ) : null}
      <ClaimDateField form={form} />
      <ReceiptsField receipts={receipts} />
      <div>
        <Label htmlFor={`${id}-mode`}>{text.paymentMode}</Label>
        <NativeSelect
          id={`${id}-mode`}
          data-testid={TEST_IDS.claimPaymentMode}
          className="mt-1"
          aria-invalid={Boolean(modeError)}
          aria-describedby={modeError ? `${id}-mode-error` : undefined}
          {...form.register("paymentMode")}
        >
          <option value="">{text.paymentModePlaceholder}</option>
          {modes.map((mode) => (
            <option key={mode.uniqueName} value={mode.uniqueName}>
              {mode.name}
            </option>
          ))}
        </NativeSelect>
        <FieldError id={`${id}-mode-error`} message={modeError} />
      </div>
      <div>
        <Label htmlFor={`${id}-description`}>{text.description}</Label>
        <Textarea
          id={`${id}-description`}
          data-testid={TEST_IDS.claimDescription}
          className="mt-1"
          placeholder={text.descriptionHint}
          {...form.register("description")}
        />
      </div>
      <LineItemsField form={form} scope={scope} type={type} />
      {/* On a phone the two actions stay in reach at the bottom while the form scrolls. */}
      <div className="sticky bottom-0 z-20 -mx-4 flex gap-2 border-t bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:static sm:mx-0 sm:justify-end sm:border-0 sm:p-0">
        {hasWork ? (
          <ConfirmDialog
            title={text.discardTitle}
            description={text.discardBody}
            confirmLabel={text.discard}
            destructive
            onConfirm={leave}
            trigger={
              <Button
                type="button"
                variant="outline"
                data-testid={TEST_IDS.claimCancel}
                className="min-h-touch"
              >
                {messages.common.cancel}
              </Button>
            }
          />
        ) : (
          <Button asChild variant="outline" className="min-h-touch">
            <Link href={ROUTES.pettyCash} data-testid={TEST_IDS.claimCancel}>
              {messages.common.cancel}
            </Link>
          </Button>
        )}
        <Button
          type="submit"
          data-testid={TEST_IDS.claimSave}
          className="min-h-touch flex-1 sm:flex-none"
          disabled={create.isPending || create.isSuccess}
        >
          {create.isPending ? text.saving : text.save}
        </Button>
      </div>
    </form>
  );
}
