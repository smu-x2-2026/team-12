"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { CheckRequest, CheckResult, IngredientInfo } from "@/lib/check-types";
import { explain } from "@/lib/explain";
import { IngredientInfoProvider } from "../ui/ingredient-name";
import { prefersLessMotion, Reveal, STEP_SHOWN } from "./motion";
import { Phone } from "./phone";
import { ChoiceScreen, GoalScreen, PickScreen, ResultScreen, type Choice, type PickOptions, type Tab } from "./phone-screens-v2";

/** 한 바퀴 도는 시간. about.css의 .about-turn과 같아야 한다 */
const TURN_MS = 900;

/** 휴대폰에서 벌어지는 일 하나. tap이 있으면 화살표가 그곳으로 가서 누른다 */
type Beat = {
  ms: number;
  request: CheckRequest;
  tap?: string;
} & (
  | { view: "goal" }
  | { view: "choice"; kind: Choice }
  | { view: "pick"; tab: Tab; pending?: boolean }
  | { view: "result"; result: CheckResult; scrolled?: Below; info?: string }
);

/** 결과 화면에서 내려가 멈출 곳. more는 "이런 건 안 사도 돼요", cards는 제품 카드다 */
type Below = "more" | "cards";
type Example = { request: CheckRequest; result: CheckResult };
type Props = {
  options: PickOptions;
  /** 사려는 것까지 담은 예시 */
  held: Example;
  /** 쓰던 것만 담은 예시 */
  picked: Example;
  /** 성분 이름마다 짧은 설명 */
  info: Record<string, IngredientInfo>;
  /** data-step이 붙은 단계 목록. 순서가 buildScenes와 같아야 한다 */
  children: ReactNode;
};

const TAP_MS = 1150;

/** 마지막 창에서 결과 보기를 누르고, 결과가 나오고, 천천히 아래로 내린다 */
function playResult({ request, result }: Example, scrolled: Below): Beat[] {
  return [
    { ms: 700, view: "pick", tab: "wanted", request },
    { ms: TAP_MS, view: "pick", tab: "wanted", request, tap: "submit" },
    { ms: 1000, view: "pick", tab: "wanted", request, pending: true },
    { ms: 2200, view: "result", request, result },
    { ms: 0, view: "result", request, result, scrolled },
  ];
}

/** 단계마다 이어지는 동작. ingredient는 마지막 단계에서 눌러 볼 성분이다. 담는 제품과 결과는 앱의 예시와 같다 */
function buildScenes({ goals }: PickOptions, held: Example, picked: Example, ingredient: string): Beat[][] {
  const full = held.request;
  const empty: CheckRequest = { ...full, goals: [], ownedIds: [], wantedIds: [] };
  const goal = goals.indexOf(full.goals[0]);

  let request: CheckRequest = { ...full, ownedIds: [], wantedIds: [] };
  // 예산과 종류는 그대로 두고 다음으로 넘어간다
  const pick: Beat[] = (["budget", "categories"] as const).flatMap((kind): Beat[] => [
    { ms: 1100, view: "choice", kind, request },
    { ms: TAP_MS, view: "choice", kind, request, tap: "submit" },
  ]);
  const add = (key: "ownedIds" | "wantedIds", tab: Tab) =>
    full[key].forEach((id, i) => {
      pick.push({ ms: TAP_MS, view: "pick", tab, request, tap: `row-${i}` });
      request = { ...request, [key]: [...request[key], id] };
    });
  add("ownedIds", "owned");
  pick.push({ ms: TAP_MS, view: "pick", tab: "owned", request, tap: "submit" });
  add("wantedIds", "wanted");
  pick.push({ ms: 0, view: "pick", tab: "wanted", request });

  return [
    [
      { ms: 700, view: "goal", request: empty },
      { ms: TAP_MS, view: "goal", request: empty, tap: `goal-${goal}` },
      { ms: 0, view: "goal", request: { ...empty, goals: full.goals } },
    ],
    pick,
    playResult(held, "more"),
    playResult(picked, "cards"),
    [
      // 화면이 다 내려간 뒤에 누른다(about.css의 .about-scroll 2초)
      { ms: 2000, view: "result", ...picked, scrolled: "cards" },
      { ms: TAP_MS, view: "result", ...picked, scrolled: "cards", tap: "ingredient" },
      { ms: 0, view: "result", ...picked, scrolled: "cards", info: ingredient },
    ],
  ];
}

const INGREDIENT = '[data-demo="cards"] button[aria-haspopup]';
const selectorOf = (tap: string) => {
  if (tap === "ingredient") return INGREDIENT;
  if (tap.startsWith("goal-")) return `[data-demo="goals"] > button:nth-of-type(${Number(tap.slice(5)) + 1})`;
  return `[data-demo="${tap}"]`;
};

/** 휴대폰 하나를 붙여 두고, 단계가 바뀔 때마다 한 바퀴 돌린다. 단계 안에서는 앱을 쓰는 모습이 저절로 이어진다 */
export function Stage({ options, held, picked, info, children }: Props) {
  // 추천 결과의 첫 카드에서 맨 위에 나오는 성분을 눌러 본다
  const [ingredient] = useState(() => explain(picked.result.cards[0], picked.request.goals, true).ingredients[0]);
  const [scenes] = useState(() => buildScenes(options, held, picked, ingredient));
  const [now, setNow] = useState({ scene: 0, beat: 0 });
  const [playing, setPlaying] = useState(false);
  const stepsRef = useRef<HTMLDivElement>(null);
  const phoneRef = useRef<HTMLDivElement>(null);
  const turnRef = useRef<HTMLDivElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLSpanElement>(null);
  const beat = scenes[now.scene][now.beat];
  // 이번 예시에서 담을 제품만 보여 준다. 담을 것이 없는 창에는 목록의 앞쪽 제품을 보여 준다
  const rowsOf = (tab: Tab) => {
    const ids = (now.scene >= 3 ? picked : held).request[tab === "owned" ? "ownedIds" : "wantedIds"];
    return ids.length > 0 ? options.products.filter((p) => ids.includes(p.id)) : options.products.slice(0, 3);
  };

  // 스크롤로 단계를 바꾼다
  useEffect(() => {
    const list = stepsRef.current;
    if (!list) return;
    const steps = [...list.querySelectorAll<HTMLElement>("[data-step]")];
    let current = 0;
    let angle = 0;
    let swap: ReturnType<typeof setTimeout> | null = null;

    const show = (scene: number) => setNow({ scene, beat: prefersLessMotion() ? scenes[scene].length - 1 : 0 });
    // 지금 단계의 글만 또렷하게 두고, 나머지는 숨긴다(about.css의 data-live)
    const showText = (scene: number) => {
      steps.forEach((step, i) => step.toggleAttribute("data-active", i === scene));
      steps[scene].dispatchEvent(new Event(STEP_SHOWN));
    };
    if (!prefersLessMotion()) {
      list.dataset.live = "";
      showText(current);
    }
    const goTo = (next: number) => {
      if (next === current) return;
      showText(next);
      const direction = next > current ? 1 : -1;
      current = next;
      if (prefersLessMotion()) return show(next);
      // 아직 뒷면이 보이기 전이면 더 돌리지 않는다. 빨리 내려도 여러 바퀴 돌지 않는다
      if (swap) return;
      angle += direction * 360;
      if (turnRef.current) turnRef.current.style.transform = `rotateY(${angle}deg)`;
      swap = setTimeout(() => {
        swap = null;
        show(current);
      }, TURN_MS / 2);
    };

    // PC에서는 화면 가운데, 좁은 화면에서는 휴대폰 아래 글이 놓이는 곳을 지나는 단계를 지금 단계로 본다
    const line = window.matchMedia("(min-width: 64rem)").matches ? 50 : 82;
    const stepObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries.findLast((e) => e.isIntersecting);
        if (entry) goTo(steps.indexOf(entry.target as HTMLElement));
      },
      { rootMargin: `-${line}% 0px -${100 - line}% 0px` },
    );
    steps.forEach((step) => stepObserver.observe(step));

    const phoneObserver = new IntersectionObserver(
      ([entry]) => {
        setPlaying(entry.isIntersecting);
        if (entry.isIntersecting && prefersLessMotion()) show(current);
      },
      { threshold: 0.5 },
    );
    if (phoneRef.current) phoneObserver.observe(phoneRef.current);
    return () => {
      stepObserver.disconnect();
      phoneObserver.disconnect();
      if (swap) clearTimeout(swap);
      delete list.dataset.live;
    };
  }, [scenes]);

  // 휴대폰이 보이는 동안 다음 동작으로 넘어간다
  useEffect(() => {
    if (!playing || now.beat >= scenes[now.scene].length - 1) return;
    const timer = setTimeout(
      () => setNow((prev) => (prev === now ? { scene: now.scene, beat: now.beat + 1 } : prev)),
      scenes[now.scene][now.beat].ms,
    );
    return () => clearTimeout(timer);
  }, [playing, now, scenes]);

  // 화살표를 누를 곳으로 옮기고, 결과 화면을 아래로 내린다
  useLayoutEffect(() => {
    const screen = screenRef.current;
    const cursor = cursorRef.current;
    if (!screen || !cursor) return;
    const scroll = screen.querySelector<HTMLElement>('[data-demo="scroll"]');
    const below = beat.view === "result" && beat.scrolled ? screen.querySelector<HTMLElement>(`[data-demo="${beat.scrolled}"]`) : null;
    const down = scroll && below ? offsetIn(below, scroll).y : 0;
    if (scroll) scroll.style.transform = down ? `translateY(${-down}px)` : "";
    const box = screen.querySelector<HTMLElement>('[data-demo="info"]');
    const name = screen.querySelector<HTMLElement>(INGREDIENT);
    if (box && scroll && name) box.style.top = `${offsetIn(name, scroll).y + name.offsetHeight + 4}px`;
    const target = beat.tap ? screen.querySelector<HTMLElement>(selectorOf(beat.tap)) : null;
    cursor.style.opacity = target && playing ? "1" : "0";
    if (target) {
      const { x, y } = offsetIn(target, screen);
      // 결과 화면은 위로 밀려 있어 그만큼 뺀다
      const top = scroll?.contains(target) ? y - down : y;
      cursor.style.transform = `translate(${x + target.offsetWidth / 2}px, ${top + target.offsetHeight * 0.65}px)`;
    }
  }, [beat, playing]);

  return (
    <div className="about-stage lg:grid lg:grid-cols-[1fr_auto] lg:gap-x-20">
      <div className="about-stage-phone lg:order-2">
        <Reveal motion="spin">
          <div ref={phoneRef} className="about-space about-float">
            <div className="about-rotor">
              <div ref={turnRef} className="about-turn">
                <Phone className="mx-auto">
                  <div ref={screenRef} className="relative flex min-h-0 flex-1 flex-col">
                    <IngredientInfoProvider info={info}>
                      {beat.view === "goal" && <GoalScreen {...options} request={beat.request} />}
                      {beat.view === "choice" && <ChoiceScreen {...options} kind={beat.kind} request={beat.request} />}
                      {beat.view === "pick" && (
                        <PickScreen rows={rowsOf(beat.tab)} request={beat.request} tab={beat.tab} pending={beat.pending ?? false} />
                      )}
                      {beat.view === "result" && (
                        <ResultScreen
                          result={beat.result}
                          request={beat.request}
                          info={beat.info ? { name: beat.info, info: info[beat.info] } : undefined}
                        />
                      )}
                    </IngredientInfoProvider>
                    <span ref={cursorRef} className="about-cursor" aria-hidden="true">
                      <svg
                        key={`${now.scene}-${now.beat}`}
                        viewBox="0 0 24 32"
                        className="about-cursor-arrow fill-navy stroke-white"
                        strokeWidth="2"
                        strokeLinejoin="round"
                      >
                        <path d="M1.5 1.5v23l5.6-5.2 4 9.4 4.6-2-4-9.2h7.8z" />
                      </svg>
                    </span>
                  </div>
                </Phone>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
      <div ref={stepsRef}>{children}</div>
    </div>
  );
}

/** ancestor 안에서의 자리. 휴대폰이 돌거나 기울어져 있어도 달라지지 않는다 */
export function offsetIn(element: HTMLElement, ancestor: HTMLElement) {
  let x = 0;
  let y = 0;
  let node: HTMLElement | null = element;
  while (node && node !== ancestor) {
    x += node.offsetLeft;
    y += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }
  return { x, y };
}
