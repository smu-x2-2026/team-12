"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { formatWon } from "@/lib/format";
import { Circles } from "./parts";

export const prefersLessMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type RevealProps = {
  /** up: 통째로 / rows: 성분 줄과 딱지 / circles: 두 원이 다가옴 / spin: 휴대폰이 돌아서 섬 */
  motion: "up" | "rows" | "circles" | "spin";
  className?: string;
  children: ReactNode;
};

/** 화면에 들어올 때 한 번 나타난다. 이미 보이는 것은 건드리지 않아 글이 깜박이지 않는다 */
export function Reveal({ motion, className, children }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element || prefersLessMotion() || element.getBoundingClientRect().top < window.innerHeight) return;
    element.dataset.wait = "";
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        delete element.dataset.wait;
        observer.disconnect();
      },
      motion === "spin" ? { threshold: 0.3 } : { rootMargin: "0px 0px -12% 0px" },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      delete element.dataset.wait;
    };
  }, [motion]);
  return (
    <div ref={ref} data-motion={motion} className={className}>
      {children}
    </div>
  );
}

/** 단계의 글이 나타날 때 stage.tsx가 그 단계에 보내는 신호 */
export const STEP_SHOWN = "about-step-shown";
const COUNT_MS = 1400;

/** 단계의 글이 나타날 때 0원에서 올라가는 금액. 화면 읽기에는 마지막 금액만 알린다 */
export function CountUp({ amount }: { amount: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const element = ref.current;
    const step = element?.closest("[data-step]");
    if (!element || !step || prefersLessMotion()) return;
    let frame = 0;
    const start = () => {
      const startedAt = performance.now();
      const tick = (now: number) => {
        const progress = Math.min(1, Math.max(0, (now - startedAt) / COUNT_MS));
        const eased = 1 - (1 - progress) ** 3;
        element.textContent = formatWon(progress === 1 ? amount : Math.round((amount * eased) / 100) * 100);
        if (progress < 1) frame = requestAnimationFrame(tick);
      };
      tick(startedAt);
    };
    step.addEventListener(STEP_SHOWN, start, { once: true });
    return () => {
      step.removeEventListener(STEP_SHOWN, start);
      cancelAnimationFrame(frame);
      element.textContent = formatWon(amount);
    };
  }, [amount]);
  return (
    <>
      <span className="sr-only">{formatWon(amount)}</span>
      <span ref={ref} aria-hidden="true">
        {formatWon(amount)}
      </span>
    </>
  );
}

/** 스크롤할 때 한 프레임에 한 번만 부른다 */
function onScrollFrame(update: () => void) {
  let frame = 0;
  const request = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(update);
  };
  request();
  window.addEventListener("scroll", request, { passive: true });
  window.addEventListener("resize", request);
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("scroll", request);
    window.removeEventListener("resize", request);
  };
}

/** 위쪽 막대의 두 원. 페이지를 내릴수록 가까워져 끝에서 우리 표시가 된다 */
export function ProgressMark() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element || prefersLessMotion()) return;
    return onScrollFrame(() => {
      const length = document.documentElement.scrollHeight - window.innerHeight;
      const progress = length > 0 ? Math.min(1, window.scrollY / length) : 1;
      element.style.setProperty("--gap", `${104 - progress * 46.86}%`);
    });
  }, []);
  return (
    <div ref={ref} className="w-11 [--gap:57.14%] [&_.about-moving]:transition-none">
      <Circles className="w-8" />
    </div>
  );
}

/** 첫 화면의 휴대폰. 누워 있다가 스크롤하면 선다 */
export function HeroPhone({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element || prefersLessMotion()) return;
    return onScrollFrame(() => {
      const progress = Math.min(1, Math.max(0, window.scrollY / (window.innerHeight * 0.4)));
      element.style.setProperty("--stand", String(progress));
    });
  }, []);
  return (
    <div className="about-space">
      <div ref={ref} className="about-3d about-hero-phone">
        {children}
      </div>
    </div>
  );
}
