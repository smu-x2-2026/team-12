// data/combinations.json을 읽는 곳. 서버에서만 쓴다.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Combination, CombinationSide } from "../judge/combinations.ts";

type Side = { label: string; names?: string[]; role?: string; front_only: boolean };
type Entry = { kind: Combination["kind"]; pair: [Side, Side]; summary: string; limit: string; source_urls: string[] };

let cached: Combination[] | null = null;

export function loadCombinations(): Combination[] {
  if (cached) return cached;
  const { combinations } = JSON.parse(readFileSync(join(process.cwd(), "data", "combinations.json"), "utf8"));
  const toSide = ({ front_only, ...side }: Side): CombinationSide => ({ ...side, frontOnly: front_only });
  cached = combinations.map(({ pair, source_urls, ...rest }: Entry) => ({
    ...rest,
    pair: [toSide(pair[0]), toSide(pair[1])],
    sources: source_urls,
  }));
  return cached as Combination[];
}
