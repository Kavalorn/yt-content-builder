import type { HttpException } from "@nestjs/common";
import { bad } from "../../../../platform/http/errors";
import { AbTestError } from "../../../publishing/public-api";
import { JobRequestError } from "../../application/jobs/job-request.error";
import { ScriptEditError } from "../../application/script/script-edit.service";

export const errorMessage = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/** Відмова наших служб — зі своїм кодом; решта — з типовим. */
export function httpFailure(error: unknown, fallback = 400): HttpException {
  const ours = error instanceof JobRequestError || error instanceof ScriptEditError || error instanceof AbTestError;
  return bad(errorMessage(error), ours ? error.status : fallback);
}
