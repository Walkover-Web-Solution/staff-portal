import { z } from "zod";

import { REGION } from "@/constants/regions";

/** What the sealed session cookie holds. Never sent to the browser as-is. */
export const sessionSchema = z.object({
  sessionId: z.string().min(1),
  /** ISO timestamp from Giddh session.expiresAt. */
  expiresAt: z.iso.datetime(),
  region: z.enum([REGION.india, REGION.unitedKingdom]),
  user: z.object({
    uniqueName: z.string().min(1),
    name: z.string(),
    email: z.string(),
  }),
  company: z
    .object({
      uniqueName: z.string().min(1),
      name: z.string(),
      branchCount: z.number().int().nonnegative(),
    })
    .optional(),
  branch: z.object({ uniqueName: z.string().min(1), name: z.string() }).optional(),
});

export type Session = z.infer<typeof sessionSchema>;

/** The part of the session the browser may see. */
export type PublicSession = Pick<Session, "user" | "company" | "branch" | "region">;

export function toPublicSession(session: Session): PublicSession {
  const { user, company, branch, region } = session;
  return { user, company, branch, region };
}
