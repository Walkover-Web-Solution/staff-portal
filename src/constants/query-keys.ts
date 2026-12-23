/** The only place TanStack Query keys are built. */
export const QUERY_KEYS = {
  session: ["session"] as const,
  companies: ["companies"] as const,
  branches: (company: string) => ["branches", company] as const,
  financialYears: (company: string) => ["financial-years", company] as const,
  claims: (scope: { company: string; branch: string; from: string; to: string }) =>
    ["claims", scope] as const,
} as const;
