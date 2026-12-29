"use client";

import { createContext, Fragment, useContext, type ReactNode } from "react";
import type { IngredientInfo } from "@/lib/check-types";
import { Tip } from "./tip";

type InfoByName = Record<string, IngredientInfo>;
const InfoContext = createContext<InfoByName>({});

/** 이 안에 있는 성분 이름은 눌러서 설명을 볼 수 있다. 밖에서는 글자로만 보인다 */
export function IngredientInfoProvider({ info, children }: { info: InfoByName; children: ReactNode }) {
  return <InfoContext value={info}>{children}</InfoContext>;
}

/** 성분 이름. 설명이 있으면 "히알루론산(보습)"처럼 쓰임을 붙인 파란 글자로 보이고, 누르면 작은 창이 열린다 */
export function IngredientName({ name }: { name: string }) {
  const info = useContext(InfoContext)[name];
  if (!info) return name;
  return (
    <Tip
      label={`${name} 설명`}
      trigger={
        <>
          {name}
          <span className="text-[0.85em] font-semibold whitespace-nowrap">({info.goodFor.join("·")})</span>
        </>
      }
      className="-my-2 py-2 text-left font-[inherit] wrap-anywhere whitespace-normal text-brand hover:text-brand-dark hover:underline"
    >
      <p className="text-lg font-extrabold">{name}</p>
      <p className="mt-1 font-bold text-brand-dark">{info.goodFor.join(", ")} 고민에 써요</p>
      <p className="mt-2 leading-relaxed">{info.summary}</p>
      <details className="mt-1">
        <summary className="min-h-11 cursor-pointer py-3 text-sm font-bold">연구 내용 보기</summary>
        <p className="text-sm">{info.evidence}</p>
        <p className="flex flex-wrap gap-x-4">
          {info.sources.map((url, i) => (
            <a
              key={url}
              href={url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center text-sm font-bold text-brand-dark underline underline-offset-4"
            >
              출처{info.sources.length > 1 && ` ${i + 1}`}(새 창)
            </a>
          ))}
        </p>
      </details>
    </Tip>
  );
}

/** 쉼표로 이어 쓴 성분 이름들 */
export function IngredientNames({ names }: { names: string[] }) {
  const info = useContext(InfoContext);
  return names.map((name, i) => {
    const last = i === names.length - 1;
    return (
      <Fragment key={name}>
        {last || !info[name] ? (
          <>
            <IngredientName name={name} />
            {!last && ","}
          </>
        ) : (
          // 누르는 이름 뒤의 쉼표가 다음 줄 맨 앞으로 넘어가지 않게 이름에 붙여 둔다
          <span className="whitespace-nowrap">
            <IngredientName name={name} />,
          </span>
        )}
        {!last && " "}
      </Fragment>
    );
  });
}
