import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { messages } from "@/messages";

export const metadata: Metadata = { title: messages.auth.loginTitle };

/** Sign-in methods (Google, MSG91 email and mobile) arrive with feature A1–A3. */
export default function LoginPage() {
  return <PageHeader title={messages.auth.loginTitle} hint={messages.auth.loginHint} />;
}
