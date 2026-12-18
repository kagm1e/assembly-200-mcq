import { getQuestionsByScope } from "./data";
import type {
  CauDaChuanBi,
  CauHoi,
  LuaChonHienThi,
  PhienLam,
  SessionConfig,
} from "./types";

export const ANSWER_LETTERS = ["A", "B", "C", "D"] as const;

export function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Sinh chuỗi nhãn A/B/C/D cho N câu sao cho:
 * - số lần xuất hiện của mỗi nhãn lệch nhau tối đa 1 (cân bằng);
 * - không có 3 câu liên tiếp cùng một nhãn (tránh đoán mẹo).
 */
export function makeBalancedLabels(count: number): string[] {
  const counts: Record<string, number> = { A: 0, B: 0, C: 0, D: 0 };
  const base = Math.floor(count / ANSWER_LETTERS.length);
  for (const letter of ANSWER_LETTERS) counts[letter] = base;
  for (const letter of shuffle([...ANSWER_LETTERS]).slice(0, count % ANSWER_LETTERS.length)) {
    counts[letter] += 1;
  }

  const result: string[] = [];
  while (result.length < count) {
    let candidates = ANSWER_LETTERS.filter((letter) => counts[letter] > 0);
    const last = result[result.length - 1];
    const beforeLast = result[result.length - 2];
    if (last && beforeLast && last === beforeLast) {
      const withoutTriple = candidates.filter((letter) => letter !== last);
      if (withoutTriple.length > 0) candidates = withoutTriple;
    }

    const total = candidates.reduce((sum, letter) => sum + counts[letter], 0);
    let pick = Math.random() * total;
    const chosen = candidates.find((letter) => {
      pick -= counts[letter];
      return pick < 0;
    });
    const letter = chosen ?? candidates[0];
    result.push(letter);
    counts[letter] -= 1;
  }
  return result;
}

function orderChoices(question: CauHoi, viTriDung: number): LuaChonHienThi[] {
  const correctId = question.dap_an;
  const correct = question.lua_chon.find((o) => o.id === correctId);
  const wrong = shuffle(question.lua_chon.filter((o) => o.id !== correctId));
  const ordered: LuaChonHienThi[] = [];
  let w = 0;
  for (let pos = 0; pos < question.lua_chon.length; pos += 1) {
    const option = pos === viTriDung && correct ? correct : wrong[w++];
    ordered.push({ ...option, label: ANSWER_LETTERS[pos] ?? option.id });
  }
  return ordered;
}

export function prepareItems(config: SessionConfig): CauDaChuanBi[] {
  let pool = config.chiCau && config.chiCau.length > 0
    ? getQuestionsByScope({ kind: "all" }).filter((q) => config.chiCau?.includes(q.so_cau))
    : getQuestionsByScope(config.scope);

  if (config.xaoCau) pool = shuffle(pool);
  const taken = pool.slice(0, Math.max(1, Math.min(config.soCau, pool.length)));

  const labels = config.canBangDapAn
    ? makeBalancedLabels(taken.length)
    : taken.map(() => ANSWER_LETTERS[Math.floor(Math.random() * ANSWER_LETTERS.length)]);

  return taken.map((question, i) => {
    const viTriDung = ANSWER_LETTERS.indexOf(labels[i] as (typeof ANSWER_LETTERS)[number]);
    const lua_chon = orderChoices(question, viTriDung >= 0 ? viTriDung : 0);
    return {
      cau: question,
      lua_chon,
      dap_an_label: lua_chon.find((o) => o.id === question.dap_an)?.label ?? question.dap_an,
    };
  });
}

export function taoPhien(config: SessionConfig): PhienLam {
  return {
    config,
    items: prepareItems(config),
    index: 0,
    luaChon: {},
    batDau: Date.now(),
  };
}

export function soCauToiDa(config: SessionConfig): number {
  if (config.chiCau && config.chiCau.length > 0) return config.chiCau.length;
  return getQuestionsByScope(config.scope).length;
}

const SESSION_KEY = "asm-phien-lam";
const WRONG_KEY = "asm-cau-sai";
const HISTORY_KEY = "asm-lich-su";

export function savePhien(phien: PhienLam) {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(phien));
  } catch {
    /* bo qua loi localStorage */
  }
}

export function loadPhien(): PhienLam | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PhienLam;
    if (!parsed.items || !Array.isArray(parsed.items) || parsed.items.length === 0) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearPhien() {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    /* bo qua loi localStorage */
  }
}

export function daLamHet(phien: PhienLam): boolean {
  return phien.items.every((item) => phien.luaChon[item.cau.so_cau] != null);
}

export function getCauSai(): number[] {
  try {
    const raw = localStorage.getItem(WRONG_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter((x) => typeof x === "number") : [];
  } catch {
    return [];
  }
}

export function addCauSai(soCau: number[]) {
  const merged = new Set([...getCauSai(), ...soCau]);
  try {
    localStorage.setItem(WRONG_KEY, JSON.stringify([...merged]));
  } catch {
    /* bo qua loi localStorage */
  }
}

export function removeCauSai(soCau: number[]) {
  const bo = new Set(soCau);
  try {
    localStorage.setItem(WRONG_KEY, JSON.stringify(getCauSai().filter((x) => !bo.has(x))));
  } catch {
    /* bo qua loi localStorage */
  }
}

export function clearCauSai() {
  try {
    localStorage.removeItem(WRONG_KEY);
  } catch {
    /* bo qua loi localStorage */
  }
}

export interface KetQua {
  tong: number;
  dung: number;
  sai: number;
  doLech: number;
  theoNhom: Array<{ so_nhom: number; ten_nhom: string; dung: number; tong: number }>;
  cauSai: Array<{
    so_cau: number;
    cau_hoi: string;
    daChon: string;
    dapAn: string;
    giai_thich: string | null;
  }>;
}

export function tinhKetQua(phien: PhienLam): KetQua {
  let dung = 0;
  const nhomMap = new Map<number, { ten_nhom: string; dung: number; tong: number }>();
  const cauSai: KetQua["cauSai"] = [];

  for (const item of phien.items) {
    const daChonLabel = phien.luaChon[item.cau.so_cau];
    const daChon = item.lua_chon.find((o) => o.label === daChonLabel);
    const isDung = daChon?.id === item.cau.dap_an;
    if (isDung) dung += 1;

    const n = nhomMap.get(item.cau.so_nhom) ?? {
      ten_nhom: item.cau.ten_nhom,
      dung: 0,
      tong: 0,
    };
    n.tong += 1;
    if (isDung) n.dung += 1;
    nhomMap.set(item.cau.so_nhom, n);

    if (!isDung) {
      cauSai.push({
        so_cau: item.cau.so_cau,
        cau_hoi: item.cau.cau_hoi,
        daChon: daChon?.noi_dung ?? "(chưa chọn)",
        dapAn: item.lua_chon.find((o) => o.id === item.cau.dap_an)?.noi_dung ?? "",
        giai_thich: item.cau.giai_thich,
      });
    }
  }

  const tong = phien.items.length;
  return {
    tong,
    dung,
    sai: tong - dung,
    doLech: tong > 0 ? Math.round((dung / tong) * 100) : 0,
    theoNhom: [...nhomMap.entries()]
      .map(([so_nhom, v]) => ({ so_nhom, ...v }))
      .sort((a, b) => a.so_nhom - b.so_nhom),
    cauSai,
  };
}

export function saveHistory(entry: {
  scope: string;
  tong: number;
  dung: number;
  thoiGian: number;
}) {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    const arr = raw ? (JSON.parse(raw) as unknown[]) : [];
    arr.unshift(entry);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(arr.slice(0, 30)));
  } catch {
    /* bo qua loi localStorage */
  }
}

export interface HistoryEntry {
  scope: string;
  tong: number;
  dung: number;
  thoiGian: number;
}

export function getHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? (arr as HistoryEntry[]) : [];
  } catch {
    return [];
  }
}
