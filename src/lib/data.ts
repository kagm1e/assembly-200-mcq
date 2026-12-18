import boDeJson from "../../data/questions.json";
import type { BoDe, CauHoi, Nhom, Scope } from "./types";

export const boDe = boDeJson as BoDe;

export function getNhom(): Nhom[] {
  return boDe.nhom;
}

export function getAllQuestions(): CauHoi[] {
  return boDe.cau_hoi;
}

export function getQuestion(soCau: number): CauHoi | undefined {
  return boDe.cau_hoi.find((q) => q.so_cau === soCau);
}

export function getQuestionsByScope(scope: Scope): CauHoi[] {
  const all = boDe.cau_hoi;
  if (scope.kind === "all") return all;
  if (scope.kind === "part") return all.filter((q) => q.phan === scope.part);
  return all.filter((q) => q.so_nhom === scope.so_nhom);
}

export function scopeLabel(scope: Scope): string {
  if (scope.kind === "all") return "Toàn bộ 200 câu";
  if (scope.kind === "part") return `Phần ${scope.part}`;
  const nhom = boDe.nhom.find((n) => n.so_nhom === scope.so_nhom);
  return nhom ? `Nhóm ${nhom.so_nhom}. ${nhom.ten_nhom}` : `Nhóm ${scope.so_nhom}`;
}

export function scopeKey(scope: Scope): string {
  if (scope.kind === "all") return "all";
  if (scope.kind === "part") return `part-${scope.part}`;
  return `nhom-${scope.so_nhom}`;
}

export function countByNhom(): Record<number, number> {
  const out: Record<number, number> = {};
  for (const q of boDe.cau_hoi) out[q.so_nhom] = (out[q.so_nhom] ?? 0) + 1;
  return out;
}

export function countCode(): number {
  return boDe.cau_hoi.filter((q) => q.code && q.code.length > 0).length;
}

export function countByNhan(nhan: string): number {
  return boDe.cau_hoi.filter((q) => q.nhan.includes(nhan)).length;
}
