import { isMore, type Level } from "@/lib/judge/coverage";

const SIZE = { width: 340, height: 262 };
const CENTER = { x: 170, y: 132 };
const RADIUS = 96;
/** 정도마다 닿는 고리. 없음도 가장 안쪽 고리에 두어 모양이 가운데로 꺼지지 않게 한다 */
const REACH: Record<Level, number> = { 없음: 0.3, 조금: 0.65, 있음: 1 };
const RINGS = [REACH.있음, REACH.조금, REACH.없음];

const corner = (i: number, count: number, reach: number) => {
  const angle = -Math.PI / 2 + (i * 2 * Math.PI) / count;
  // 서버와 브라우저의 소수점 끝자리가 달라도 같은 글자가 되게 자른다
  return { x: (CENTER.x + RADIUS * reach * Math.cos(angle)).toFixed(1), y: (CENTER.y + RADIUS * reach * Math.sin(angle)).toFixed(1) };
};
const outline = (reaches: number[]) =>
  reaches.map((reach, i) => corner(i, reaches.length, reach)).map(({ x, y }) => `${x},${y}`).join(" ");

type Props = {
  /** 꼭짓점 이름. 맨 위부터 시계 방향 */
  goals: string[];
  product: Level[];
  /** 쓰던 것이 없으면 null */
  mine: Level[] | null;
};

/** 관리 목적마다 성분이 있는 정도. 파란 면은 이 제품, 점선은 내 화장품이고, 채워지는 곳에 파란 점을 찍는다 */
export function Radar({ goals, product, mine }: Props) {
  const count = goals.length;
  const label = goals
    .map((goal, i) => `${goal}: 이 제품 ${product[i]}${mine ? `, 내 화장품 ${mine[i]}` : ""}`)
    .join(". ");
  const isGained = (i: number) => (mine ? isMore(product[i], mine[i]) : product[i] === "있음");
  return (
    <figure className="rounded-2xl bg-soft px-3 pt-4 pb-3">
      <svg viewBox={`0 0 ${SIZE.width} ${SIZE.height}`} role="img" aria-label={label} className="mx-auto block w-full max-w-sm">
        {RINGS.map((reach) => (
          <polygon key={reach} points={outline(goals.map(() => reach))} strokeLinejoin="round" className="fill-white stroke-line-strong" />
        ))}
        {goals.map((goal, i) => {
          const end = corner(i, count, 1);
          return <line key={goal} x1={CENTER.x} y1={CENTER.y} x2={end.x} y2={end.y} className="stroke-line" />;
        })}
        {mine && (
          <polygon
            points={outline(mine.map((level) => REACH[level]))}
            strokeWidth="1.75"
            strokeDasharray="1 4.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="fill-none stroke-ink/70"
          />
        )}
        {/* 제품을 바꾸면 가운데에서 다시 펼쳐진다(globals.css의 radar-grow) */}
        <g key={product.join()} className="radar-grow" style={{ transformOrigin: `${CENTER.x}px ${CENTER.y}px` }}>
          <polygon
            points={outline(product.map((level) => REACH[level]))}
            strokeWidth="2.5"
            strokeLinejoin="round"
            className="fill-brand/20 stroke-brand"
          />
          {product.map((level, i) => {
            const { x, y } = corner(i, count, REACH[level]);
            return isGained(i) ? (
              <circle key={goals[i]} cx={x} cy={y} r="6" strokeWidth="2.5" className="fill-brand stroke-white" />
            ) : (
              <circle key={goals[i]} cx={x} cy={y} r="3.5" strokeWidth="2" className="fill-white stroke-brand" />
            );
          })}
        </g>
        {goals.map((goal, i) => {
          const { x, y } = corner(i, count, 1);
          const side = Math.sign(Math.round(Number(x) - CENTER.x));
          const below = Number(y) > CENTER.y;
          return (
            <text
              key={goal}
              x={Number(x) + side * 11}
              y={Number(y) + (side === 0 ? (below ? 24 : -14) : 4.5)}
              textAnchor={side === 0 ? "middle" : side > 0 ? "start" : "end"}
              className={`text-[12.5px] ${isGained(i) ? "fill-brand font-bold" : "fill-ink-sub"}`}
            >
              {goal}
            </text>
          );
        })}
      </svg>
      <figcaption className="mt-1 flex justify-center gap-5 text-[13px] text-ink-sub">
        <span className="flex items-center gap-1.5">
          <span aria-hidden="true" className="size-3 rounded-[4px] border-2 border-brand bg-brand/20" />이 제품
        </span>
        {mine && (
          <span className="flex items-center gap-1.5">
            <span aria-hidden="true" className="w-4 border-t-2 border-dotted border-ink/60" />내 화장품
          </span>
        )}
      </figcaption>
    </figure>
  );
}
