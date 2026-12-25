import { z } from "zod";

import { APP_CONFIG } from "@/config/app";
import { GIDDH_API } from "@/constants/giddh-api";
import { HTTP_STATUS } from "@/constants/http";
import { selectedCompany } from "@/features/companies/server";
import { appError } from "@/lib/api/errors";
import { giddhRequest } from "@/lib/api/giddh-client";
import { withSession } from "@/lib/api/route-handler";
import { sniffImageType } from "@/lib/files/image-type";
import { APP_ERROR_CODE } from "@/types/api";

type Params = { company: string; file: string };

/** Giddh answers the stored file as base64 text. */
const uploadedFileSchema = z.object({ uploadedFile: z.string().min(1) });

const notFound = () => appError(APP_ERROR_CODE.notFound, undefined, HTTP_STATUS.notFound);

/**
 * A receipt image of the selected company (D5), read with the session. The
 * type comes from the bytes; anything that is not an image is refused, which
 * keeps a stored file from ever running as a page on our own address.
 */
export const GET = withSession<Params>(async ({ session, params, timezoneOffset }) => {
  if (params.company !== selectedCompany(session).uniqueName) throw notFound();
  const body = await giddhRequest<unknown>({
    path: GIDDH_API.uploadedFile(params.company, params.file),
    session,
    timezoneOffset,
  });
  const file = uploadedFileSchema.safeParse(body);
  if (!file.success) throw notFound();
  const bytes = Buffer.from(file.data.uploadedFile, "base64");
  const type = sniffImageType(bytes);
  if (!type) throw notFound();
  return new Response(bytes, {
    headers: {
      "Content-Type": type,
      "Content-Disposition": "inline",
      "Cache-Control": `private, max-age=${APP_CONFIG.receipts.imageCacheSeconds}`,
    },
  });
});
