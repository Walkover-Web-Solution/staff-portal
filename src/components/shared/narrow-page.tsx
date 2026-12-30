import type { ReactNode } from "react";

/** Keeps lists and details at a comfortable reading width on a wide screen. */
export function NarrowPage({ children }: { children: ReactNode }) {
  return <div className="w-full max-w-2xl">{children}</div>;
}
