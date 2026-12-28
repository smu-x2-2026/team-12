"use server";

import type { CheckResult } from "@/lib/check-types";
import { check, parseRequest } from "@/lib/server/check";

export async function runCheck(input: unknown): Promise<CheckResult> {
  return check(parseRequest(input));
}
