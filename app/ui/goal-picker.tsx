import type { ReactNode } from "react";
import { optionOff, optionOn } from "./app-frame";
import { Tile } from "./kind-tile";

/** 관리 목적마다 붙이는 그림. 이름은 data/rules.json의 goal_roles와 같아야 한다. 없으면 그림 자리를 비운다 */
const ART: Record<string, ReactNode> = {
  "수분·보습": (
    <>
      <path d="M20 4c6 8 11 13.500 11 20a11 11 0 0 1-22 0C9 17.500 14 12 20 4z" className="fill-pic-sky" />
      <path d="M9 24c3.500-3 7.500-3 11 0s7.500 3 11 0a11 11 0 0 1-22 0z" className="fill-pic-blue" />
      <path d="M18 12c-2 2.500-3.500 4.500-4.300 6.500" className="stroke-white" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  "피부 장벽": (
    <>
      <path d="M20 4l13 5v10c0 8-5.500 14-13 17C12.500 33 7 27 7 19V9z" className="fill-pic-violet" />
      <path d="M20 4l13 5v10c0 8-5.500 14-13 17z" className="fill-pic-purple" />
      <path d="M14 20l4.500 4.500L27 15.500" className="stroke-white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  "진정·붉은기": (
    <>
      <path d="M33 6C18 6 8 12 8 23c0 6 4 10 10 10C29 33 33 21 33 6z" className="fill-pic-leaf" />
      <path d="M6 35c5-9 11-15 19-20M16 22.500V16M20 19h6" className="stroke-pic-green" strokeWidth="2.200" strokeLinecap="round" />
    </>
  ),
  "피지·모공": (
    <>
      <circle cx="17" cy="23" r="13" className="fill-pic-cream" />
      <path d="M12 20h.01M18 17h.01M15 26h.01M21 24h.01M18 31h.01" className="stroke-pic-sand" strokeWidth="3" strokeLinecap="round" />
      <path d="M30 4c3.500 4.500 6 7.500 6 11a6 6 0 0 1-12 0c0-3.500 2.500-6.500 6-11z" className="fill-pic-yellow" />
      <path d="M27.500 15a2.500 2.500 0 0 0 2.500 2.500" className="stroke-white" strokeWidth="1.800" strokeLinecap="round" />
    </>
  ),
  "톤·잡티": (
    <>
      <circle cx="20" cy="20" r="15" className="fill-pic-cream" />
      <path d="M20 5a15 15 0 0 0 0 30z" className="fill-pic-sand" />
      <path d="M12 15h.01M15 23h.01M10 22h.01" className="stroke-pic-brown" strokeWidth="3" strokeLinecap="round" />
      <path d="M28 12v6M25 15h6" className="stroke-pic-amber" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  주름: (
    <>
      <circle cx="20" cy="20" r="15" className="fill-pic-pink" />
      <path
        d="M11 15c3-2.200 6-2.200 9 0s6 2.200 9 0M11 21c3-2.200 6-2.200 9 0s6 2.200 9 0M13 27c2.300-1.700 4.700-1.700 7 0s4.700 1.700 7 0"
        className="stroke-pic-rose"
        strokeWidth="2.200"
        strokeLinecap="round"
      />
    </>
  ),
};

const SIZE = {
  page: { art: "h-14 md:h-20 lg:h-16", rank: "top-1.5 right-1.5 size-6 text-sm" },
  lg: { art: "h-14", rank: "top-1.5 right-1.5 size-6 text-sm" },
  sm: { art: "h-7", rank: "top-0.5 right-0.5 size-4 text-xs" },
};

type TileProps = {
  name: string;
  /** 0이면 고르지 않은 것 */
  rank: number;
  /** page는 담기의 첫 창, lg는 소개 화면 속 휴대폰의 같은 창, sm은 도움말 그림 */
  size: keyof typeof SIZE;
  children?: ReactNode;
};

/** 관리 목적 칸. 종류 칸과 같은 모양이고, 체크 대신 순위를 붙인다 */
export function GoalTile({ name, rank, size, children }: TileProps) {
  return (
    <Tile label={name} on={rank > 0} size={size} light>
      <svg viewBox="0 0 40 40" fill="none" className={SIZE[size].art}>
        {ART[name]}
      </svg>
      {rank > 0 && (
        <span className={`absolute flex items-center justify-center rounded-full bg-brand font-bold text-white ${SIZE[size].rank}`}>
          {rank}
        </span>
      )}
      {children}
    </Tile>
  );
}

type Props = {
  goals: string[];
  maxGoals: number;
  /** 누른 순서가 순위다 */
  picked: string[];
  onChange: (picked: string[]) => void;
  /** 주면 그림 칸으로 보여 준다. 없으면 글자 버튼이다 */
  tile?: "page" | "lg";
};

/** 관리 목적 버튼. 담기와 소개 화면에서 똑같이 쓴다 */
export function GoalPicker({ goals, maxGoals, picked, onChange, tile }: Props) {
  return goals.map((goal) => {
    const rank = picked.indexOf(goal) + 1;
    return (
      <button
        key={goal}
        type="button"
        aria-pressed={rank > 0}
        aria-label={rank > 0 ? `${goal}, ${rank}순위` : goal}
        disabled={rank === 0 && picked.length >= maxGoals}
        onClick={() => onChange(rank > 0 ? picked.filter((g) => g !== goal) : [...picked, goal])}
        className={
          tile
            ? "group flex flex-col rounded-xl *:w-full disabled:pointer-events-none disabled:opacity-40"
            : `flex min-h-11 items-center gap-2 rounded-lg border px-3.5 text-sm hover:border-brand disabled:border-line disabled:bg-muted ${rank > 0 ? optionOn : optionOff}`
        }
      >
        {tile ? (
          <GoalTile name={goal} rank={rank} size={tile} />
        ) : (
          <>
            {rank > 0 && (
              <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-brand text-xs font-extrabold text-white">{rank}</span>
            )}
            {goal}
          </>
        )}
      </button>
    );
  });
}
