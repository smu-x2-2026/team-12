import { useSyncExternalStore } from "react";
import type { CheckRequest } from "@/lib/check-types";

// 담은 제품은 이 브라우저에만 둔다. 서버로 보내 저장하지 않는다
const KEY = "ingredient-pick-v1";
const listeners = new Set<() => void>();
/** 저장을 막아 둔 브라우저에서는 창을 닫을 때까지만 기억한다 */
let blocked = false;
let memory: string | null = null;

function read(): string | null {
  if (blocked) return memory;
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    blocked = true;
    return memory;
  }
}

export function save(request: CheckRequest) {
  memory = JSON.stringify(request);
  try {
    window.localStorage.setItem(KEY, memory);
    blocked = false;
  } catch {
    blocked = true;
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // 다른 탭에서 담은 것도 맞춘다
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** 저장된 글. 서버에서 그릴 때는 비어 있다 */
export const useSavedText = () => useSyncExternalStore(subscribe, read, () => null);
export const useSaveBlocked = () => useSyncExternalStore(subscribe, () => blocked, () => false);
