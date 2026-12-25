import { TEST_IDS } from "@/constants/test-ids";

/** A field's error, linked to it with aria-describedby. Renders nothing when there is none. */
export function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p
      id={id}
      role="alert"
      data-testid={TEST_IDS.fieldError}
      className="mt-1 text-sm text-status-rejected"
    >
      {message}
    </p>
  );
}
