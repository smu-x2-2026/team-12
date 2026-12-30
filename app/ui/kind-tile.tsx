// 제품 종류를 그림으로 보여 주는 칸. 담기 화면, ? 도움말, 사용법, 소개 화면이 함께 쓴다.
// 용기 모양을 직접 그렸다. 제품 사진은 product-photo.tsx에 있다.
import { Fragment, type ReactNode } from "react";
import { CheckMark } from "./app-frame";

/** 이름은 data/rules.json의 categories, data/product-kinds.json의 own_tile과 같아야 한다. 그림이 없는 종류는 첫 글자를 보여 준다 */
const ART: Record<string, ReactNode> = {
  토너: (
    <>
      <rect x="18" y="3" width="12" height="10" rx="2" className="fill-pic-cap" />
      <rect x="20" y="13" width="8" height="3" className="fill-pic-blue" />
      <rect x="13" y="16" width="22" height="37" rx="4" className="fill-pic-sky" />
      <rect x="16" y="19" width="3" height="31" rx="1.500" className="fill-white/60" />
      <path d="M22 30h9M22 34h9M22 38h5" className="stroke-pic-cap" strokeWidth="1.500" strokeLinecap="round" />
    </>
  ),
  패드: (
    <>
      <ellipse cx="24" cy="12" rx="15" ry="6" className="fill-white stroke-pic-green" strokeWidth="1.500" />
      <ellipse cx="24" cy="9" rx="15" ry="6" className="fill-white stroke-pic-green" strokeWidth="1.500" />
      <path d="M17 9h.01M22 7h.01M24 11h.01M29 8h.01M31 11h.01" className="stroke-pic-leaf" strokeWidth="2" strokeLinecap="round" />
      <rect x="6" y="18" width="36" height="7" rx="2" className="fill-pic-green" />
      <path d="M8 25h32v23a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5z" className="fill-pic-leaf" />
      <rect x="11" y="29" width="3" height="19" rx="1.500" className="fill-white/60" />
      <path d="M19 35h13M19 39h13M19 43h8" className="stroke-pic-cap" strokeWidth="1.500" strokeLinecap="round" />
    </>
  ),
  "에센스·세럼·앰플": (
    <>
      <path d="M20 8a4 4 0 0 1 8 0v7h-8z" className="fill-pic-cap" />
      <rect x="17" y="14" width="14" height="7" rx="1.500" className="fill-pic-sand" />
      <path d="M17 21h14c3.500 1.500 5 4 5 7v20a5 5 0 0 1-5 5H17a5 5 0 0 1-5-5V28c0-3 1.500-5.500 5-7z" className="fill-pic-amber" />
      <rect x="15" y="28" width="3" height="21" rx="1.500" className="fill-white/50" />
      <rect x="20" y="31" width="13" height="14" rx="1" className="fill-pic-cream" />
      <path d="M23 36h7M23 40h4" className="stroke-pic-brown" strokeWidth="1.500" strokeLinecap="round" />
    </>
  ),
  로션: (
    <>
      <path d="M13 4h13a2 2 0 0 1 2 2v2h-3v7h-4V8h-8z" className="fill-pic-sand" />
      <rect x="17" y="14" width="12" height="5" rx="1.500" className="fill-pic-sand" />
      <path d="M17 19h12c5 1.500 8 4 8 9v19a6 6 0 0 1-6 6H15a6 6 0 0 1-6-6V28c0-5 3-7.500 8-9z" className="fill-pic-cream" />
      <rect x="12" y="28" width="3" height="20" rx="1.500" className="fill-white/80" />
      <path d="M19 34h12M19 38h12M19 42h7" className="stroke-pic-cap" strokeWidth="1.500" strokeLinecap="round" />
    </>
  ),
  크림: (
    <>
      <rect x="4" y="16" width="40" height="11" rx="3" className="fill-pic-cream" />
      <path d="M4 23h40v1a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" className="fill-pic-sand" />
      <path d="M6 28h36v14a8 8 0 0 1-8 8H14a8 8 0 0 1-8-8z" className="fill-pic-pink" />
      <rect x="10" y="31" width="3" height="13" rx="1.500" className="fill-white/60" />
      <path d="M18 36h14M21 40h8" className="stroke-pic-cap" strokeWidth="1.500" strokeLinecap="round" />
    </>
  ),
  선크림: (
    <>
      <path d="M11 3h26l-4 39H15z" className="fill-pic-yellow" />
      <path d="M11 3h26l-.4 4H11.400z" className="fill-pic-amber" />
      <rect x="15" y="42" width="18" height="11" rx="2" className="fill-white stroke-pic-amber" strokeWidth="1.500" />
      <circle cx="24" cy="21" r="4.500" className="fill-white" />
      <path
        d="M24 12v2.500M24 27.500V30M15 21h2.500M30.500 21H33M17.600 14.600l1.800 1.800M28.600 25.600l1.800 1.800M17.600 27.400l1.800-1.800M28.600 16.400l1.800-1.800"
        className="stroke-white"
        strokeWidth="1.800"
        strokeLinecap="round"
      />
      <path d="M20 35h8" className="stroke-pic-brown" strokeWidth="1.500" strokeLinecap="round" />
    </>
  ),
  미스트: (
    <>
      <path d="M19 6h10a4 4 0 0 1 4 4v7H19z" className="fill-pic-purple" />
      <rect x="17" y="18" width="18" height="35" rx="4" className="fill-pic-violet" />
      <rect x="20" y="21" width="3" height="29" rx="1.500" className="fill-white/60" />
      <path d="M26 31h5M26 35h5M26 39h3" className="stroke-pic-cap" strokeWidth="1.500" strokeLinecap="round" />
      <path d="M14 10h.01M8 6h.01M8 10.500h.01M8 15h.01" className="stroke-pic-blue" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
};

/** 종류 그림만. 그림이 없는 종류면 아무것도 그리지 않는다 */
export function KindArtwork({ name, className }: { name: string; className: string }) {
  if (!ART[name]) return null;
  return (
    <svg viewBox="0 0 48 56" fill="none" aria-hidden="true" className={className}>
      {ART[name]}
    </svg>
  );
}

const SIZE = {
  page: {
    box: "h-24 rounded-xl md:h-36 lg:h-32",
    art: "h-16 md:h-24 lg:h-20",
    all: "text-lg md:text-2xl",
    name: "mt-1.5 text-sm md:mt-2 md:text-base lg:text-sm",
    check: "top-1.5 right-1.5 size-5 md:size-6",
  },
  lg: { box: "h-24 rounded-xl", art: "h-16", all: "text-lg", name: "mt-1.5 text-sm", check: "top-1.5 right-1.5 size-5" },
  md: { box: "h-12 rounded-lg", art: "h-9", all: "text-xs", name: "mt-1 text-xs", check: "top-1 right-1 size-4" },
  sm: { box: "h-11 rounded-md", art: "h-8", all: "text-xs", name: "mt-0.5 text-xs", check: "top-0.5 right-0.5 size-3" },
};

type TileProps = {
  /** 그림 밑에 적는 이름 */
  label: string;
  on: boolean;
  /** page는 담기의 창(화면 크기에 따라 커진다), lg는 소개 화면 속 휴대폰의 같은 창, md는 제품 목록 위의 두 줄, sm은 도움말 그림 */
  size: keyof typeof SIZE;
  /** 이름을 굵게 쓰지 않는다 */
  light?: boolean;
  /** 그림 대신 글자를 넣는 칸에만 회색 바탕을 깐다 */
  filled?: boolean;
  /** 그림 칸 안에 넣는 것 */
  children: ReactNode;
};

/** 그림 칸과 이름. 보이는 모양만 그린다. 누르는 일은 이것을 감싼 버튼이 맡는다 */
export function Tile({ label, on, size, light = false, filled = false, children }: TileProps) {
  const style = SIZE[size];
  const weight = light ? "font-normal" : on ? "font-bold" : "font-semibold";
  return (
    <span className="block text-center leading-tight">
      <span
        aria-hidden="true"
        className={`relative flex items-center justify-center border ${style.box} ${
          on ? "border-brand" : "border-transparent group-hover:border-line-strong"
        } ${filled ? "bg-muted" : "bg-white"}`}
      >
        {children}
      </span>
      <span className={`block ${style.name} ${weight} ${on ? "text-brand" : "text-ink-sub"}`}>
        {/* 긴 이름은 가운뎃점 뒤에서만 줄을 바꾼다 */}
        {label.split("·").map((part, i) => (
          <Fragment key={part}>
            {i > 0 && (
              <>
                ·<wbr />
              </>
            )}
            {part}
          </Fragment>
        ))}
      </span>
    </span>
  );
}

type Props = {
  /** null이면 전체 */
  name: string | null;
  on: boolean;
  size: keyof typeof SIZE;
  children?: ReactNode;
};

/** 제품 종류 칸 */
export function KindTile({ name, on, size, children }: Props) {
  const style = SIZE[size];
  const art = name === null ? null : ART[name];
  return (
    <Tile label={name ?? "전체"} on={on} size={size} filled={!art}>
      {art ? (
        <svg viewBox="0 0 48 56" fill="none" className={style.art}>
          {art}
        </svg>
      ) : (
        <span className={`font-extrabold text-ink ${style.all}`}>{name === null ? "ALL" : name[0]}</span>
      )}
      {on && <CheckMark className={`absolute ${style.check}`} />}
      {children}
    </Tile>
  );
}
