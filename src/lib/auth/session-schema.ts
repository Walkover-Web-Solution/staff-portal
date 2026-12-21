import { z } from "zod";

import { REGION } from "@/constants/regions";

/** What the stored session holds (decision D12). It lives in localStorage. */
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
