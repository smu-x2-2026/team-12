// 성분 읽기(spec.md F2). 계산만 한다. 파일을 읽지 않고 화면도 모른다.

export type IngredientEntry = {
  name: string;
  aliases: string[];
  role: string;
  main_role: boolean;
  limit_percent: number | null;
  /** 식약처 고시에 적힌 기능성 성분의 함량(%). 최대 한도가 아니므로 추정에만 쓴다 */
  notice_percent?: number;
};

export type IngredientIndex = Map<string, IngredientEntry>;

export type Zone = "앞쪽" | "1% 이하" | "알 수 없음" | "따로 표시";

/**
 * 구간을 정한 근거. 화면에서 추정을 사실처럼 쓰지 않으려고 남긴다.
 * - 공개 함량: 그 성분의 함량이 적혀 있다
 * - 순서: 1%를 넘는 성분보다 앞에 있다
 * - 추정: 1% 이하 단서보다 앞이거나 뒤라는 것만 안다
 * - 없음: 단서가 없다
 */
export type ZoneBasis = "공개 함량" | "순서" | "추정" | "없음";

export type ReadIngredient = {
  position: number;
  raw: string;
  name: string;
  /** 사전에 없으면 "확인 필요". 비교에서 뺀다 */
  status: "확인" | "확인 필요";
  role: string | null;
  mainRole: boolean;
  percent: number | null;
  /** 추출물, 발효여과물, 식물수. 적힌 함량이 물까지 더한 양일 수 있다 */
  waterBased: boolean;
  zone: Zone;
  basis: ZoneBasis;
};

export const FRAGRANCE_ROLE = "fragrance";
const COLORANT_ROLE = "colorant";
const isSeparate = (role: string | null) =>
  role === FRAGRANCE_ROLE || role === COLORANT_ROLE;
const COLORANT = /^(CI\s*\d{5}|[적황청녹흑자등]색\s*(제\s*)?\d+\s*호?)/i;
const WATER_BASED = /(추출물|추출액|발효물|여과물|용해물|수액|(?<!정제)수)$/;
const AMOUNT = /\(\s*([\d.,]+)\s*(%|ppm|ppb)\s*\)|\s+([\d.,]+)\s*(%|ppm|ppb)\s*$/i;
const UNITS_PER_PERCENT: Record<string, number> = {
  "%": 1,
  ppm: 10_000,
  ppb: 10_000_000,
};

/** 띄어쓰기, 전각 문자, 대소문자 차이를 없앤 비교용 이름 */
function toKey(name: string): string {
  return name.normalize("NFKC").replace(/\s+/g, "").toLowerCase();
}

export function buildIngredientIndex(entries: IngredientEntry[]): IngredientIndex {
  const index: IngredientIndex = new Map();
  for (const entry of entries) {
    for (const name of [entry.name, ...entry.aliases]) {
      const key = toKey(name);
      const existing = index.get(key);
      if (existing && existing !== entry) {
        throw new Error(`성분 사전에 같은 표기가 두 번 있어요: ${name}`);
      }
      index.set(key, entry);
    }
  }
  return index;
}

/** 이 쉼표가 성분을 나누는 쉼표가 아니라 숫자의 일부인지 */
function isCommaInNumber(before: string, after: string): boolean {
  if (!/\d$/.test(before) || !/^\d/.test(after)) return false;
  // 1,2-헥산다이올: 성분 이름이 숫자로 시작한다
  if (/^\s*[\d,]+$/.test(before)) return true;
  // 2-올레아미도-1,3-옥타데칸다이올: 이름 가운데에 -1,3-처럼 자리 번호가 두 개 있다
  if (/^\d+-/.test(before.trim()) && /-\d$/.test(before) && /^\d-/.test(after)) return true;
  // (11,000ppm) 또는 11,000ppm
  return /^\d{3}(?!\d)[\d,.]*\s*(%|ppm|ppb)/i.test(after);
}

/** 한 줄로 적힌 전성분을 성분 목록으로 나눈다 */
export function splitIngredients(text: string): string[] {
  const tokens: string[] = [];
  let current = "";
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    const isSeparator =
      /[，;\r\n]/.test(char) ||
      (char === "," && !isCommaInNumber(current, text.slice(i + 1)));
    if (isSeparator) {
      tokens.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  tokens.push(current);
  return tokens.map((token) => token.trim()).filter(Boolean);
}

/** 이름과 공개 함량을 나눈다. 함량은 %로 바꾼다 */
export function readAmount(raw: string): { name: string; percent: number | null } {
  const match = raw.match(AMOUNT);
  if (!match) return { name: raw.trim(), percent: null };
  const value = Number((match[1] ?? match[3]).replace(/,/g, ""));
  const unit = (match[2] ?? match[4]).toLowerCase();
  return {
    name: raw.replace(AMOUNT, "").trim(),
    percent: Number.isFinite(value) ? value / UNITS_PER_PERCENT[unit] : null,
  };
}

/** 적힌 순서의 성분 목록을 읽어 이름을 맞추고 구간을 나눈다 */
export function readIngredients(
  rawIngredients: string[],
  index: IngredientIndex,
  lowContentPercent: number,
): ReadIngredient[] {
  const items = rawIngredients.map((raw) => {
    const { name, percent } = readAmount(raw);
    const entry = index.get(toKey(name));
    const isColorant = !entry && COLORANT.test(name);
    return {
      raw,
      percent,
      name: entry?.name ?? name,
      known: Boolean(entry) || isColorant,
      role: entry?.role ?? (isColorant ? COLORANT_ROLE : null),
      mainRole: entry?.main_role ?? false,
      waterBased: WATER_BASED.test(name),
      // 1% 이하라고 짐작할 값. 사용 한도가 없으면 고시에 적힌 함량을 본다
      limit: entry?.limit_percent ?? entry?.notice_percent ?? null,
    };
  });

  // 향료와 착색제는 순서와 상관없이 적을 수 있어 단서로 쓰지 않는다.
  // 추출물처럼 물까지 더한 양일 수 있는 함량도 다른 성분의 경계를 정하지 못한다
  const canBeClue = (item: (typeof items)[number]) => !isSeparate(item.role) && !item.waterBased;
  const lastHigh = items.findLastIndex(
    (item) => canBeClue(item) && item.percent !== null && item.percent > lowContentPercent,
  );
  // 공개된 함량이 사용 한도보다 먼저다
  const firstLow = items.findIndex((item, i) => {
    const clue = item.percent ?? item.limit;
    return i > lastHigh && canBeClue(item) && clue !== null && clue <= lowContentPercent;
  });

  const findZone = (i: number): { zone: Zone; basis: ZoneBasis } => {
    const { role, percent, waterBased } = items[i];
    if (isSeparate(role)) return { zone: "따로 표시", basis: "없음" };
    // 물까지 더한 양이 1% 이하면 성분은 더 적다. 1%를 넘으면 성분이 얼마인지 몰라 순서로 본다
    if (percent !== null && !(waterBased && percent > lowContentPercent)) {
      return {
        zone: percent > lowContentPercent ? "앞쪽" : "1% 이하",
        basis: "공개 함량",
      };
    }
    if (i < lastHigh) return { zone: "앞쪽", basis: "순서" };
    if (firstLow !== -1 && i >= firstLow) return { zone: "1% 이하", basis: "추정" };
    // 1%를 넘는 단서와 1% 이하 단서 사이는 어느 쪽인지 알 수 없다
    if (firstLow !== -1 && lastHigh === -1) return { zone: "앞쪽", basis: "추정" };
    return { zone: "알 수 없음", basis: "없음" };
  };

  return items.map((item, i) => ({
    position: i + 1,
    raw: item.raw,
    name: item.name,
    status: item.known ? "확인" : "확인 필요",
    role: item.role,
    mainRole: item.mainRole,
    percent: item.percent,
    waterBased: item.waterBased,
    ...findZone(i),
  }));
}
