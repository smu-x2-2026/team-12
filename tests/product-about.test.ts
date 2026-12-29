import assert from "node:assert/strict";
import { test } from "node:test";
import { getPickOptions } from "../lib/server/check.ts";

test("담기 화면의 모든 제품에 짧은 설명이 있고, 의약품처럼 들리는 말이나 광고 수치가 없다", () => {
  for (const { id, about, market } of getPickOptions().products) {
    assert.ok(about && about.length <= 120, id);
    assert.ok(market?.url, `${id} 출처`);
    assert.doesNotMatch(about, /치료|완치|기미|여드름|아토피|염증|효능|재생|미백|\d+\s*(%|시간|배|주 만에)/, id);
  }
});
