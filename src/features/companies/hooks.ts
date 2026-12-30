"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { QUERY_KEYS } from "@/constants/query-keys";
import { ROUTES } from "@/constants/routes";
import type { PublicSession } from "@/lib/auth/session-schema";

import { companiesApi } from "./api";
import { needsBranch, sortByName } from "./schema";

/**
 * Who is signed in, and the selected company and branch.
 * `enabled: false` reads what is already known without asking the server. The
 * header uses it: a request started from the header could finish before the
 * page below it has hydrated, and the page would then not match its server HTML.
 */
export function useSession({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: QUERY_KEYS.session,
    queryFn: ({ signal }) => companiesApi.session(signal),
    enabled,
  });
}

/** Sorted here and not on the server, so a list saved on the device is in order too. */
export function useCompanies() {
  return useQuery({
    queryKey: QUERY_KEYS.companies,
    queryFn: ({ signal }) => companiesApi.companies(signal),
    select: sortByName,
  });
}

export function useBranches(company: string | undefined) {
  return useQuery({
    queryKey: QUERY_KEYS.branches(company ?? ""),
    queryFn: ({ signal }) => companiesApi.branches(signal),
    enabled: Boolean(company),
  });
}

function useSelect(
  select: (uniqueName: string) => Promise<PublicSession>,
  next: (session: PublicSession) => string,
) {
  const router = useRouter();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: select,
    onSuccess: (session) => {
      queryClient.setQueryData(QUERY_KEYS.session, session);
      router.push(next(session));
    },
    onError: (error) => toast.error(error.message),
  });
}

export function useSelectCompany() {
  return useSelect(companiesApi.selectCompany, ({ company }) =>
    company && needsBranch(company) ? ROUTES.branches : ROUTES.pettyCash,
  );
}

export function useSelectBranch() {
  return useSelect(companiesApi.selectBranch, () => ROUTES.pettyCash);
}
