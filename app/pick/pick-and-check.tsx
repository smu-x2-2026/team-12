"use client";

import { useEffect, useEffectEvent, useMemo, useState, useTransition } from "react";
import type { CheckRequest, CheckResult, ProductSummary } from "@/lib/check-types";
import { readSaved } from "@/lib/saved";
import { save, useSavedText } from "../ui/saved-store";
import { runCheck } from "./actions";
import { PickForm } from "./pick-form";
import { ResultView } from "./result-view";

type Props = {
  products: ProductSummary[];
  goals: string[];
  maxGoals: number;
  budgets: number[];
  sample: CheckRequest;
};

export function PickAndCheck({ products, goals, maxGoals, budgets, sample }: Props) {
  const savedText = useSavedText();
  const saved = useMemo(
    () => readSaved(savedText, { productIds: products.map((p) => p.id), goals, maxGoals, budgets }),
    [savedText, products, goals, maxGoals, budgets],
  );
  // 예시를 보는 동안에는 따로 두어, 저장해 둔 내 제품을 덮어쓰지 않는다
  const [sampleRequest, setSampleRequest] = useState<CheckRequest | null>(null);
  const isSample = sampleRequest !== null;
  const request = sampleRequest ?? saved;
  const [result, setResult] = useState<{ request: CheckRequest; value: CheckResult } | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [failed, setFailed] = useState(false);
  const [isPending, startTransition] = useTransition();

  // 결과 화면을 방문 기록에 한 칸으로 넣는다. 뒤로 가기를 누르면 담은 제품이 그대로 있는 화면으로 온다
  useEffect(() => {
    const onPopState = (event: PopStateEvent) => setShowResult(Boolean(event.state?.checkResult));
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const change = (next: CheckRequest) => {
    if (isSample) setSampleRequest(next);
    else save(next);
    // 담은 것이 바뀌면 앞으로 가기로 예전 결과가 나오지 않게 한다
    setResult(null);
  };

  const submit = (selected: CheckRequest) => {
    setFailed(false);
    startTransition(async () => {
      try {
        const next = await runCheck(selected);
        // 새로고침이나 앞으로 가기로 이미 결과 칸에 있으면 또 쌓지 않는다
        if (!window.history.state?.checkResult) {
          window.history.pushState({ checkResult: true }, "");
        }
        setResult({ request: selected, value: next });
        setShowResult(true);
      } catch {
        setFailed(true);
      }
    });
  };

  // 사용법의 "이 예시의 결과 화면 보기"로 들어오면 예시를 담고 바로 결과를 보여 준다
  const openSample = useEffectEvent(() => {
    if (!window.location.hash.endsWith("#sample")) return;
    setSampleRequest(sample);
    submit(sample);
  });
  useEffect(() => {
    // 화면이 다 그려진 다음에 한 번만 연다
    const timer = setTimeout(() => openSample(), 0);
    return () => clearTimeout(timer);
  }, []);

  const leaveSample = () => {
    setSampleRequest(null);
    setResult(null);
    setFailed(false);
    // 새로고침해도 예시가 다시 열리지 않게 주소에서 지운다
    const { href } = window.location;
    window.history.replaceState(null, "", href.replace(/#sample$/, ""));
  };

  if (result && showResult) {
    return (
      <ResultView
        products={products}
        result={result.value}
        request={result.request}
        isSample={isSample}
        onBack={() => window.history.back()}
      />
    );
  }
  return (
    <PickForm
      products={products}
      goals={goals}
      maxGoals={maxGoals}
      budgets={budgets}
      request={request}
      isSample={isSample}
      onLeaveSample={leaveSample}
      onChange={change}
      onSubmit={() => submit(request)}
      isPending={isPending}
      failed={failed}
    />
  );
}
