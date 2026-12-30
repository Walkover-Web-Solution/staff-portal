"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { type ReactNode, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { FieldError } from "@/components/shared/field-error";
import { LoadingState } from "@/components/shared/loading-state";
import { QueryGate } from "@/components/shared/query-gate";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { CLAIM_STATUS, CLAIM_TYPE, type ClaimType } from "@/constants/claims";
import { ROUTES } from "@/constants/routes";
import { TEST_IDS } from "@/constants/test-ids";
import { URL_PARAM } from "@/constants/url-params";
import { WorkspaceGate } from "@/features/companies/components/workspace-gate";
import { useSession } from "@/features/companies/hooks";
import { AppError } from "@/lib/api/errors";
import { useQueriesRestored } from "@/lib/api/use-queries-restored";
import { flashSuccess } from "@/lib/flash";
import { formatAmount } from "@/lib/formatters/currency";
import { apiToInputDate, toInputDate } from "@/lib/formatters/date";
import { cn } from "@/lib/utils";
import { formatMessage, messages } from "@/messages";
import { APP_ERROR_CODE } from "@/types/api";

import {
  useCachedClaim,
  useClaimRecord,
  useCreateClaim,
  usePaymentModes,
  useReceipts,
} from "../create-hooks";
import { type Account, type ClaimForm, claimFormSchema } from "../create-schema";
import { claimDraft, type ClaimDraft, lastPaymentMode } from "../draft";
import { outbox } from "../outbox";
import type { ClaimRecord } from "../record";
import type { Claim, Workspace } from "../schema";
import { useOutboxSync } from "../use-outbox-sync";
import { ClaimDateField } from "./claim-date-field";
import { ClaimTotal, LineItemsField } from "./line-items-field";
import { ReceiptsField } from "./receipts-field";
import { SimilarNotice } from "./similar-notice";

/** New expense or income claim (F7) for the selected company and branch. */
export function NewClaimScreen({ type }: { type: ClaimType }) {
  // Next keeps a page mounted, hidden, after you leave it. A claim that was
  // saved or discarded must not come back, so the form is replaced by a new
  // one once this page is hidden.
  const params = useSearchParams();
  const correcting = params.get(URL_PARAM.correct) ?? "";
  const copying = correcting ? "" : (params.get(URL_PARAM.copy) ?? "");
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
        <SourceGate scope={scope} claimId={correcting || copying} rejectedOnly={correcting !== ""}>
          {(source, record) => (
            <PaymentModesGate
              // A claim belongs to one company and branch: its accounts exist only there.
              key={`${scope.company}/${scope.branch}/${correcting}/${copying}/${formNumber}`}
              scope={scope}
              type={type}
              rejected={correcting ? source : null}
              copied={correcting ? null : source}
              record={record}
              onFinished={finish}
              onStartOver={newForm}
            />
          )}
        </SourceGate>
      )}
    </WorkspaceGate>
  );
}

type SourceGateProps = {
  scope: Workspace;
  claimId: string;
  rejectedOnly: boolean;
  children: (source: Claim | null, record: ClaimRecord | null) => ReactNode;
};

/** Finds the earlier claim named in the address, with its lines. No name means a new claim. */
function SourceGate({ scope, claimId, rejectedOnly, children }: SourceGateProps) {
  const claim = useCachedClaim(scope, claimId);
  const record = useClaimRecord(scope, claimId);
  const restored = useQueriesRestored();
  if (!claimId) return <>{children(null, null)}</>;
  if (claim && (!rejectedOnly || claim.status === CLAIM_STATUS.rejected)) {
    // The form starts from these lines, so it waits for them. Without them it starts empty.
    if (record.isLoading) return <LoadingState />;
    return <>{children(claim, record.data ?? null)}</>;
  }
  if (!claim && !restored) return <LoadingState />;
  const text = messages.claimDetails;
  return (
    <EmptyState
      title={text.notLoadedTitle}
      hint={text.notLoadedHint}
      action={
        <Button asChild variant="outline" className="min-h-touch">
          <Link href={ROUTES.pettyCash} data-testid={TEST_IDS.backToClaims}>
            {text.backToClaims}
          </Link>
        </Button>
      }
    />
  );
}

type FormProps = {
  scope: Workspace;
  type: ClaimType;
  /** The rejected claim this one replaces. */
  rejected: Claim | null;
  /** An earlier claim this one repeats. */
  copied: Claim | null;
  /** The lines of either, when Giddh gives them. */
  record: ClaimRecord | null;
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
  rejected,
  copied,
  record,
  modes,
  onFinished,
  onStartOver,
}: FormProps & { modes: Account[] }) {
  const id = useId();
  const text = messages.newClaim;
  const source = rejected ?? copied;
  const router = useRouter();
  const { data: session } = useSession();
  const sync = useOutboxSync();
  // What was being written last time, and the mode of payment used last, come back (D15).
  const [saved] = useState(() => {
    const store = claimDraft(scope, type, source?.uniqueName);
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
      date: saved.draft?.date || (rejected && apiToInputDate(rejected.date)) || saved.today,
      paymentMode:
        known(saved.draft?.paymentMode || record?.paymentMode || "") || known(saved.mode),
      description: saved.draft?.description ?? source?.description ?? "",
      items: (saved.draft?.items ?? record?.items ?? []).map((item) => ({
        ...item,
        amount: item.amount ?? Number.NaN,
      })),
    },
  });
  const { errors, isDirty } = form.formState;
  // The note is optional, so it stays folded until it is wanted or already has text.
  const [noteOpen, setNoteOpen] = useState(() => form.getValues("description") !== "");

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
      className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start lg:gap-6"
      onSubmit={save}
    >
      <div className="flex min-w-0 flex-col gap-4">
        {rejected ? (
          <CorrectionNotice claim={rejected} filled={Boolean(record?.items.length)} />
        ) : null}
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
        <div className="rounded-lg border bg-card">
          <div className="flex flex-col gap-6 p-4 sm:p-6">
            {source ? null : <TypeSwitch type={type} />}
            <div className="grid gap-4 sm:grid-cols-2">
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
              <ClaimDateField form={form} />
            </div>
            <LineItemsField form={form} scope={scope} type={type} />
            <ReceiptsField receipts={receipts} />
          </div>
          <div className="border-t px-4 py-2 sm:px-6">
            {noteOpen ? (
              <div className="py-2">
                <Label htmlFor={`${id}-description`}>{text.description}</Label>
                <Textarea
                  id={`${id}-description`}
                  data-testid={TEST_IDS.claimDescription}
                  className="mt-1"
                  placeholder={text.descriptionHint}
                  {...form.register("description")}
                />
              </div>
            ) : (
              <Button
                type="button"
                variant="link"
                data-testid={TEST_IDS.claimAddNote}
                className="min-h-touch px-0"
                onClick={() => {
                  // Shown at once, so the first key pressed already lands in the field.
                  flushSync(() => setNoteOpen(true));
                  document.getElementById(`${id}-description`)?.focus();
                }}
              >
                {text.addNote}
              </Button>
            )}
          </div>
        </div>
      </div>
      {/* On a phone the parts below take their own place in the form, so the actions can stick. */}
      <div className="contents lg:flex lg:flex-col lg:gap-4 lg:rounded-lg lg:border lg:bg-card lg:p-6">
        <div className="rounded-lg border bg-card p-4 lg:border-0 lg:p-0">
          <ClaimTotal form={form} />
        </div>
        <SimilarNotice form={form} scope={scope} type={type} replaces={rejected?.uniqueName} />
        {/* On a phone the two actions stay in reach at the bottom while the form scrolls. */}
        <div className="sticky bottom-0 z-20 -mx-4 flex gap-2 border-t bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:static lg:mx-0 lg:flex-col-reverse lg:border-0 lg:bg-transparent lg:p-0">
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
            className="min-h-touch flex-1 lg:flex-none"
            disabled={create.isPending || create.isSuccess}
          >
            {create.isPending ? text.saving : text.save}
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">{text.draftKept}</p>
      </div>
    </form>
  );
}

/** Expense or income, one tap apart. Each keeps its own draft. */
function TypeSwitch({ type }: { type: ClaimType }) {
  return (
    <nav
      aria-label={messages.newClaim.switchType}
      className="inline-flex self-start overflow-hidden rounded-lg border border-input"
    >
      {Object.values(CLAIM_TYPE).map((choice) => (
        <Link
          key={choice}
          href={ROUTES.newClaim(choice)}
          replace
          aria-current={choice === type ? "page" : undefined}
          data-testid={TEST_IDS.claimTypeSwitch(choice)}
          className={cn(
            "inline-flex min-h-touch items-center px-6 text-sm font-medium focus-visible:-outline-offset-2",
            choice === type ? "bg-primary text-primary-foreground" : "hover:bg-accent",
          )}
        >
          {messages.claims.types[choice]}
        </Link>
      ))}
    </nav>
  );
}

/**
 * Why the earlier claim was rejected and what it said. Giddh's list names only
 * its first account and the total, so the lines are typed again, not guessed.
 */
function CorrectionNotice({ claim, filled }: { claim: Claim; filled: boolean }) {
  const text = messages.newClaim;
  const before = formatMessage(text.correctionBefore, {
    account: claim.accountName,
    amount: formatAmount(claim.amount, claim.currencySymbol),
  });
  return (
    <div
      role="status"
      data-testid={TEST_IDS.correctionNotice}
      className="rounded-lg bg-status-rejected-bg px-4 py-3 text-sm text-status-rejected"
    >
      <p className="font-medium">
        {text.correctionTitle} {claim.statusMessage}
      </p>
      <p>
        {before} {filled ? text.correctionFilled : text.correctionHint}
      </p>
    </div>
  );
}
