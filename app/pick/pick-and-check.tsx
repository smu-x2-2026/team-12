"use client";

import { useEffect, useState, useTransition } from "react";
import type { CheckRequest, CheckResult, ProductSummary } from "@/lib/check-types";
import { runCheck } from "./actions";
import { PickForm } from "./pick-form";
import { ResultView } from "./result-view";

type Props = { products: ProductSummary[]; goals: string[]; budgets: number[] };

export function PickAndCheck({ products, goals, budgets }: Props) {
  const [request, setRequest] = useState<CheckRequest>({
    ownedIds: [],
    wantedIds: [],
    goal: goals[0],
    avoidFragrance: false,
    budget: null,
  });
  const [result, setResult] = useState<CheckResult | null>(null);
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
    setRequest(next);
    // 담은 것이 바뀌면 앞으로 가기로 예전 결과가 나오지 않게 한다
    setResult(null);
  };

  const submit = () => {
    setFailed(false);
    startTransition(async () => {
      try {
        const next = await runCheck(request);
        // 새로고침이나 앞으로 가기로 이미 결과 칸에 있으면 또 쌓지 않는다
        if (!window.history.state?.checkResult) {
          window.history.pushState({ checkResult: true }, "");
        }
        setResult(next);
        setShowResult(true);
      } catch {
        setFailed(true);
      }
    });
  };

  if (result && showResult) {
    return <ResultView result={result} goal={request.goal} onBack={() => window.history.back()} />;
  }
  return (
    <PickForm
      products={products}
      goals={goals}
      budgets={budgets}
      request={request}
      onChange={change}
      onSubmit={submit}
      isPending={isPending}
      failed={failed}
    />
  );
}
