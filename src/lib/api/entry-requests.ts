import type { EntryRequest, EntryRequestStatus } from "@/entries/types";

/**
 * V2 contract (design only). The Giddh endpoints for generic approval requests
 * don't exist yet (discovery Q15); V1 claims use the petty cash endpoints.
 */
export interface EntryRequestService {
  list(filter: {
    status?: EntryRequestStatus;
    from: string;
    to: string;
    page: number;
  }): Promise<EntryRequest[]>;
  get(id: string): Promise<EntryRequest>;
  submit<TPayload>(type: string, payload: TPayload): Promise<EntryRequest<TPayload>>;
}
