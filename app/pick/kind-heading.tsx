import { KindArtwork } from "../ui/kind-tile";

/** 결과에서 제품을 종류별로 나눌 때 묶음 위에 두는 이름과 개수 */
export function KindHeading({ kind, count }: { kind: string; count: number }) {
  return (
    <h2 className="flex items-center gap-1.5 pb-2 font-bold">
      <KindArtwork name={kind} className="h-6" />
      {kind}
      <span className="text-sm font-normal text-ink-sub">{count}개</span>
    </h2>
  );
}
