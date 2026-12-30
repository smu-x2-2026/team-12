"use client";

import { useLayoutEffect, useRef, useState } from "react";
import type { CheckRequest, CheckResult, IngredientInfo } from "@/lib/check-types";
import { resultTitle } from "@/lib/explain";
import { formatWon } from "@/lib/format";
import { IngredientInfoProvider } from "../ui/ingredient-name";
import { SampleTag } from "./parts";
import { Phone } from "./phone";
import { ResultScreen } from "./phone-screens-v2";
import { offsetIn } from "./stage-v2";

export type PreviewExample = {
  title: string;
  /** 관리 목적, 쓰던 것, 사려는 것 */
  facts: { label: string; value: string }[];
  request: CheckRequest;
  result: CheckResult;
};

/** 상황을 고르면 휴대폰에 그 결과가 나온다. 고른 상황은 예시이고, 결과는 앱과 같은 계산이다 */
export function Preview({ examples, info }: { examples: PreviewExample[]; info: Record<string, IngredientInfo> }) {
  const [picked, setPicked] = useState(0);
  const [down, setDown] = useState(false);
  const phoneRef = useRef<HTMLDivElement>(null);
  const { facts, request, result } = examples[picked];

  useLayoutEffect(() => {
    const scroll = phoneRef.current?.querySelector<HTMLElement>('[data-demo="scroll"]');
    const more = scroll?.querySelector<HTMLElement>('[data-demo="chart"]') ?? scroll?.querySelector<HTMLElement>('[data-demo="more"]');
    if (scroll && more) scroll.style.transform = down ? `translateY(${-offsetIn(more, scroll).y}px)` : "";
  }, [picked, down]);

  return (
    <div className="grid items-center gap-x-20 gap-y-6 lg:grid-cols-[1fr_auto]">
      <div>
        <h2 className="text-3xl leading-tight font-extrabold tracking-tight sm:text-5xl sm:leading-[1.15]">
          이럴 때 어떤 결과가 나올까요?
        </h2>
        <fieldset className="mt-6 sm:mt-10">
          <legend className="sr-only">미리 볼 상황</legend>
          <div className="grid grid-cols-3 gap-2">
            {examples.map(({ title }, i) => (
              <label
                key={title}
                className="flex min-h-14 cursor-pointer items-center justify-center rounded-xl border border-line-strong px-2 py-2 text-center text-sm font-semibold text-ink-sub text-balance break-keep hover:border-brand has-checked:border-brand has-checked:font-bold has-checked:text-brand has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand sm:text-base"
              >
                <input
                  type="radio"
                  name="about-preview"
                  className="sr-only"
                  checked={i === picked}
                  onChange={() => {
                    setPicked(i);
                    setDown(false);
                  }}
                />
                {title}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="mt-4 flex items-start justify-between gap-3">
          <dl className="space-y-1">
            {facts.map(({ label, value }) => (
              <div key={label} className="flex gap-3">
                <dt className="w-20 shrink-0 text-ink-sub">{label}</dt>
                <dd className="font-bold">{value}</dd>
              </div>
            ))}
          </dl>
          <SampleTag />
        </div>
        <p role="status" className="sr-only">
          결과: {resultTitle(result)}
          {result.savings && `. 아낄 돈 ${formatWon(result.savings.amount)}`}
        </p>
      </div>
      <div>
        <div ref={phoneRef} className="about-preview">
          <Phone className="mx-auto">
            <IngredientInfoProvider info={info}>
              <ResultScreen key={picked} result={result} request={request} />
            </IngredientInfoProvider>
          </Phone>
        </div>
        <button
          type="button"
          onClick={() => setDown(!down)}
          disabled={result.cards.length + result.needless.length + result.switches.length + result.extras.length === 0}
          className="mx-auto mt-4 block min-h-11 rounded-lg px-4 font-bold text-brand-dark underline underline-offset-4 disabled:invisible"
        >
          {down ? "처음으로 올리기" : "아래쪽 결과 보기"}
        </button>
      </div>
    </div>
  );
}
