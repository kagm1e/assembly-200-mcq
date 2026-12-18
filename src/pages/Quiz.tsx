import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { boDe, countByNhom, getQuestionsByScope, scopeLabel } from "../lib/data";
import {
  addCauSai,
  clearCauSai,
  clearPhien,
  daLamHet,
  getCauSai,
  getHistory,
  loadPhien,
  removeCauSai,
  saveHistory,
  savePhien,
  taoPhien,
  tinhKetQua,
  type KetQua,
} from "../lib/quiz";
import type { PhienLam, Scope, SessionConfig } from "../lib/types";

type View = "setup" | "quiz" | "result";

const NHOM = boDe.nhom;
const COUNTS = countByNhom();

const KEY_SCOPE: Record<string, string> = { all: "all", A: "A", B: "B" };

function scopeKey(scope: Scope): string {
  if (scope.kind === "all") return KEY_SCOPE.all;
  if (scope.kind === "part") return KEY_SCOPE[scope.part];
  return `n${scope.so_nhom}`;
}

function scopeTuParam(nhom: string | null, phan: string | null): Scope | null {
  if (nhom && /^\d+$/.test(nhom) && NHOM.some((n) => n.so_nhom === Number(nhom))) {
    return { kind: "nhom", so_nhom: Number(nhom) };
  }
  if (phan === "A" || phan === "B") return { kind: "part", part: phan };
  return null;
}

function dinhDangThoiGian(ms: number): string {
  const phut = Math.floor(ms / 60000);
  const giay = Math.floor((ms % 60000) / 1000);
  return phut > 0 ? `${phut} phút ${giay} giây` : `${giay} giây`;
}

export default function Quiz() {
  const [params] = useSearchParams();
  const [view, setView] = useState<View>("setup");
  const [phien, setPhien] = useState<PhienLam | null>(null);
  const [ketQua, setKetQua] = useState<KetQua | null>(null);
  const [saved, setSaved] = useState<PhienLam | null>(null);
  const [thongBao, setThongBao] = useState<string | null>(null);
  const [soCauSai, setSoCauSai] = useState<number>(() => getCauSai().length);
  const [lichSu, setLichSu] = useState(() => getHistory().slice(0, 3));

  const [scope, setScope] = useState<Scope>({ kind: "all" });
  const [soCau, setSoCau] = useState(20);
  const [xaoCau, setXaoCau] = useState(true);
  const [canBang, setCanBang] = useState(true);

  const daKhoiTao = useRef(false);
  const cuonLen = () => window.scrollTo({ top: 0, behavior: "smooth" });

  const batDau = useCallback((config: SessionConfig) => {
    const p = taoPhien(config);
    setPhien(p);
    setKetQua(null);
    setView("quiz");
    setThongBao(null);
    savePhien(p);
    cuonLen();
  }, []);

  // Đọc URL (?nhom=, ?phan=, ?mode=quick|wrong) đúng một lần khi mở trang.
  useEffect(() => {
    if (daKhoiTao.current) return;
    daKhoiTao.current = true;

    const cu = loadPhien();
    if (cu && !daLamHet(cu)) setSaved(cu);

    const mode = params.get("mode");
    if (mode === "quick") {
      batDau({ scope: { kind: "all" }, soCau: 20, xaoCau: true, canBangDapAn: true });
      return;
    }
    if (mode === "wrong") {
      const ids = getCauSai();
      if (ids.length === 0) {
        setThongBao("Chưa có câu sai nào được ghi lại. Hãy làm một lượt luyện tập trước.");
        return;
      }
      batDau({
        scope: { kind: "all" },
        soCau: ids.length,
        xaoCau: true,
        canBangDapAn: true,
        chiCau: ids,
      });
      return;
    }

    const sc = scopeTuParam(params.get("nhom"), params.get("phan"));
    if (!sc) return;

    if (cu && !daLamHet(cu) && !cu.config.chiCau && scopeKey(cu.config.scope) === scopeKey(sc)) {
      setScope(sc);
      setSoCau(cu.items.length);
      setPhien(cu);
      setView("quiz");
      return;
    }

    const tong = getQuestionsByScope(sc).length;
    const n = Math.min(sc.kind === "nhom" ? tong : 20, tong);
    setScope(sc);
    setSoCau(n);
    batDau({ scope: sc, soCau: n, xaoCau: true, canBangDapAn: true });
  }, [params, batDau]);

  useEffect(() => {
    if (view === "quiz" && phien) savePhien(phien);
  }, [phien, view]);

  const hienTai = phien?.items[phien.index];
  const chonLabel = hienTai ? (phien?.luaChon[hienTai.cau.so_cau] ?? null) : null;
  const laCauCuoi = phien ? phien.index + 1 >= phien.items.length : false;

  const soDung = useMemo(() => {
    if (!phien) return 0;
    return phien.items.reduce((sum, item) => {
      const chon = phien.luaChon[item.cau.so_cau];
      if (!chon) return sum;
      const pick = item.lua_chon.find((o) => o.label === chon);
      return sum + (pick?.id === item.cau.dap_an ? 1 : 0);
    }, 0);
  }, [phien]);

  const soDaTraLoi = phien
    ? phien.items.filter((item) => phien.luaChon[item.cau.so_cau]).length
    : 0;

  const chonDapAn = useCallback((label: string) => {
    setPhien((prev) => {
      if (!prev) return prev;
      const item = prev.items[prev.index];
      if (!item || prev.luaChon[item.cau.so_cau]) return prev;
      return { ...prev, luaChon: { ...prev.luaChon, [item.cau.so_cau]: label } };
    });
  }, []);

  const ketThuc = useCallback(() => {
    if (!phien) return;
    const kq = tinhKetQua(phien);
    const dungIds: number[] = [];
    const saiIds: number[] = [];
    for (const item of phien.items) {
      const chon = phien.luaChon[item.cau.so_cau];
      const pick = item.lua_chon.find((o) => o.label === chon);
      (pick?.id === item.cau.dap_an ? dungIds : saiIds).push(item.cau.so_cau);
    }
    if (saiIds.length > 0) addCauSai(saiIds);
    if (dungIds.length > 0) removeCauSai(dungIds);
    saveHistory({
      scope: scopeLabel(phien.config.scope),
      tong: kq.tong,
      dung: kq.dung,
      thoiGian: Date.now(),
    });
    setKetQua(kq);
    setView("result");
    setSoCauSai(getCauSai().length);
    setLichSu(getHistory().slice(0, 3));
    clearPhien();
    setSaved(null);
    cuonLen();
  }, [phien]);

  const cauKe = useCallback(() => {
    if (!phien) return;
    if (laCauCuoi) {
      ketThuc();
      return;
    }
    setPhien({ ...phien, index: Math.min(phien.index + 1, phien.items.length - 1) });
    cuonLen();
  }, [phien, laCauCuoi, ketThuc]);

  // Phím tắt: 1-4 / A-D chọn, Enter hoặc → sang câu kế.
  useEffect(() => {
    if (view !== "quiz") return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (!chonLabel && hienTai) {
        const key = e.key.toLowerCase();
        const num = ["1", "2", "3", "4"].indexOf(key);
        const letter = ["a", "b", "c", "d"].indexOf(key);
        const pos = num >= 0 ? num : letter;
        if (pos >= 0 && pos < hienTai.lua_chon.length) {
          e.preventDefault();
          chonDapAn(hienTai.lua_chon[pos].label);
        }
        return;
      }

      if (chonLabel && (e.key === "Enter" || e.key === " " || e.key === "ArrowRight")) {
        e.preventDefault();
        cauKe();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view, chonLabel, hienTai, chonDapAn, cauKe]);

  const tongTheoScope = getQuestionsByScope(scope).length;

  // Đổi phạm vi nhỏ hơn thì kéo số câu đang chọn xuống theo.
  useEffect(() => {
    if (soCau > tongTheoScope) setSoCau(tongTheoScope);
  }, [soCau, tongTheoScope]);

  const cacMucSoCau = useMemo(() => {
    const base = [10, 20, 30, 50].filter((n) => n < tongTheoScope);
    return [...base, tongTheoScope];
  }, [tongTheoScope]);

  const batDauTuSetup = () => {
    batDau({ scope, soCau: Math.min(soCau, tongTheoScope), xaoCau, canBangDapAn: canBang });
  };

  const tiepTuc = () => {
    if (!saved) return;
    setPhien(saved);
    setView("quiz");
    cuonLen();
  };

  const huyLuu = () => {
    clearPhien();
    setSaved(null);
  };

  const lamLai = () => {
    if (!phien) return;
    batDau(phien.config);
  };

  const onCauSai = () => {
    const ids = getCauSai();
    if (ids.length === 0) return;
    batDau({
      scope: { kind: "all" },
      soCau: ids.length,
      xaoCau: true,
      canBangDapAn: true,
      chiCau: ids,
    });
  };

  // ------------------------------ SETUP ------------------------------
  if (view === "setup") {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-[var(--text)] mb-1">Luyện tập trắc nghiệm</h1>
        <p className="text-sm text-[var(--text-muted)] mb-6">
          Nội dung lấy nguyên văn từ file đề; mỗi lượt sẽ đảo thứ tự câu và chia đều vị trí đáp án.
        </p>

        {thongBao ? (
          <div className="mb-5 rounded-xl border border-[var(--border)] bg-[var(--bg-soft)] p-4 text-sm text-[var(--text-muted)]">
            {thongBao}
          </div>
        ) : null}

        {saved ? (
          <div className="pop-in mb-6 rounded-2xl border border-[var(--primary)] bg-[var(--bg-card)] p-5 shadow-sm">
            <div className="font-semibold text-[var(--text)]">Có lượt làm dở</div>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              {scopeLabel(saved.config.scope)} · đã trả lời{" "}
              {saved.items.filter((i) => saved.luaChon[i.cau.so_cau]).length}/{saved.items.length}{" "}
              câu · lưu lúc {new Date(saved.batDau).toLocaleString()}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button className="btn-primary" onClick={tiepTuc}>
                Tiếp tục
              </button>
              <button className="btn-soft" onClick={huyLuu}>
                Bỏ lượt này
              </button>
            </div>
          </div>
        ) : null}

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-6 shadow-sm">
          <h2 className="text-lg font-bold text-[var(--text)] mb-4">1. Chọn phạm vi</h2>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setScope({ kind: "all" })}
              className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold transition ${
                scope.kind === "all"
                  ? "border-[var(--primary)] bg-[var(--primary)] text-white"
                  : "border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)] hover:border-[var(--primary)]"
              }`}
            >
              Toàn bộ (200)
            </button>
            {(["A", "B"] as const).map((p) => (
              <button
                key={p}
                onClick={() => setScope({ kind: "part", part: p })}
                className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold transition ${
                  scope.kind === "part" && scope.part === p
                    ? "border-[var(--primary)] bg-[var(--primary)] text-white"
                    : "border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)] hover:border-[var(--primary)]"
                }`}
              >
                Phần {p} (100)
              </button>
            ))}
            <button
              onClick={() => setScope({ kind: "nhom", so_nhom: NHOM[0].so_nhom })}
              className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold transition ${
                scope.kind === "nhom"
                  ? "border-[var(--primary)] bg-[var(--primary)] text-white"
                  : "border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)] hover:border-[var(--primary)]"
              }`}
            >
              Theo nhóm
            </button>
          </div>

          {scope.kind === "nhom" ? (
            <label className="mt-4 block text-sm text-[var(--text-muted)]">
              Nhóm
              <select
                value={scope.so_nhom}
                onChange={(e) => setScope({ kind: "nhom", so_nhom: Number(e.target.value) })}
                className="ml-2 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] px-2 py-1.5 text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
              >
                {NHOM.map((n) => (
                  <option key={n.so_nhom} value={n.so_nhom}>
                    {n.so_nhom}. {n.ten_nhom} ({COUNTS[n.so_nhom]} câu)
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          <h2 className="mt-7 text-lg font-bold text-[var(--text)] mb-3">2. Số câu mỗi lượt</h2>
          <div className="flex flex-wrap gap-2">
            {cacMucSoCau.map((n) => (
              <button
                key={n}
                onClick={() => setSoCau(n)}
                className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold transition ${
                  soCau === n
                    ? "border-[var(--primary)] bg-[var(--primary)] text-white"
                    : "border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)] hover:border-[var(--primary)]"
                }`}
              >
                {n === tongTheoScope ? `Tất cả (${n})` : `${n} câu`}
              </button>
            ))}
          </div>

          <h2 className="mt-7 text-lg font-bold text-[var(--text)] mb-3">3. Tuỳ chọn</h2>
          <div className="space-y-2.5 text-sm">
            <label className="flex cursor-pointer items-start gap-2.5 text-[var(--text)]">
              <input
                type="checkbox"
                checked={xaoCau}
                onChange={(e) => setXaoCau(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-teal-600"
              />
              <span>
                Đảo thứ tự câu hỏi
                <span className="block text-[var(--text-muted)]">
                  Mỗi lượt là một thứ tự khác nhau.
                </span>
              </span>
            </label>
            <label className="flex cursor-pointer items-start gap-2.5 text-[var(--text)]">
              <input
                type="checkbox"
                checked={canBang}
                onChange={(e) => setCanBang(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-teal-600"
              />
              <span>
                Cân bằng vị trí đáp án đúng
                <span className="block text-[var(--text-muted)]">
                  Chia đều A/B/C/D trong lượt làm, không quá 2 câu liên tiếp cùng vị trí.
                </span>
              </span>
            </label>
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[var(--text-muted)]">
              {scopeLabel(scope)} · {Math.min(soCau, tongTheoScope)}/{tongTheoScope} câu
            </p>
            <button className="btn-primary" onClick={batDauTuSetup}>
              Bắt đầu làm →
            </button>
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-semibold text-[var(--text)]">Câu sai đã gặp: {soCauSai}</div>
              <p className="text-sm text-[var(--text-muted)]">
                Câu chọn sai được lưu lại; câu làm đúng sẽ tự động được gỡ khỏi danh sách.
              </p>
            </div>
            <div className="flex gap-2">
              <button className="btn-primary" onClick={onCauSai} disabled={soCauSai === 0}>
                Ôn câu sai
              </button>
              <button
                className="btn-soft"
                onClick={() => {
                  clearCauSai();
                  setSoCauSai(0);
                }}
                disabled={soCauSai === 0}
              >
                Xóa
              </button>
            </div>
          </div>
        </div>

        {lichSu.length > 0 ? (
          <div className="mt-6">
            <h2 className="mb-3 text-lg font-semibold text-[var(--text)]">Lượt gần đây</h2>
            <div className="space-y-2">
              {lichSu.map((h, i) => (
                <div
                  key={`${h.thoiGian}-${i}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-4 py-2.5 text-sm"
                >
                  <span className="text-[var(--text)]">{h.scope}</span>
                  <span className="text-[var(--text-muted)]">
                    {h.dung}/{h.tong} đúng ({Math.round((h.dung / h.tong) * 100)}%) ·{" "}
                    {new Date(h.thoiGian).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  // ------------------------------ RESULT ------------------------------
  if (view === "result" && ketQua && phien) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="pop-in rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-6 shadow-sm">
          <h1 className="text-2xl font-bold text-[var(--text)]">Kết quả lượt làm</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            {scopeLabel(phien.config.scope)} · {dinhDangThoiGian(Date.now() - phien.batDau)}
          </p>

          <div className="mt-5 flex flex-wrap items-end gap-4">
            <div className="text-5xl font-bold text-[var(--primary)]">{ketQua.doLech}%</div>
            <div className="text-sm text-[var(--text-muted)]">
              Đúng {ketQua.dung}/{ketQua.tong} câu · sai {ketQua.sai}
            </div>
          </div>

          <div className="progress-track mt-4">
            <div className="progress-fill" style={{ width: `${ketQua.doLech}%` }} />
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <button className="btn-primary" onClick={lamLai}>
              Làm lại (xáo mới)
            </button>
            <button className="btn-soft" onClick={onCauSai} disabled={soCauSai === 0}>
              Ôn câu sai ({soCauSai})
            </button>
            <button
              className="btn-soft"
              onClick={() => {
                setView("setup");
                setPhien(null);
                setKetQua(null);
              }}
            >
              Thiết lập khác
            </button>
            <Link to="/" className="btn-soft">
              Trang chủ
            </Link>
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-6 shadow-sm">
          <h2 className="text-lg font-bold text-[var(--text)] mb-3">Theo nhóm</h2>
          <div className="space-y-3">
            {ketQua.theoNhom.map((n) => (
              <div key={n.so_nhom}>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[var(--text)]">
                    {n.so_nhom}. {n.ten_nhom}
                  </span>
                  <span className="text-[var(--text-muted)]">
                    {n.dung}/{n.tong}
                  </span>
                </div>
                <div className="progress-track mt-1.5">
                  <div
                    className="progress-fill"
                    style={{ width: `${n.tong > 0 ? (n.dung / n.tong) * 100 : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {ketQua.cauSai.length > 0 ? (
          <div className="mt-6">
            <h2 className="mb-3 text-lg font-bold text-[var(--text)]">
              Câu sai ({ketQua.cauSai.length})
            </h2>
            <div className="space-y-4">
              {ketQua.cauSai.map((c) => (
                <div
                  key={c.so_cau}
                  className="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-5 shadow-sm"
                >
                  <div className="text-xs uppercase tracking-wide text-[var(--text-muted)]">
                    Câu {c.so_cau}
                  </div>
                  <div className="mt-1 font-semibold text-[var(--text)]">{c.cau_hoi}</div>
                  <div className="mt-2 text-sm text-[var(--wrong)]">Bạn chọn: {c.daChon}</div>
                  <div className="text-sm text-[var(--correct)]">Đáp án: {c.dapAn}</div>
                  {c.giai_thich ? (
                    <div className="mt-2 text-sm text-[var(--text-muted)]">{c.giai_thich}</div>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="pop-in mt-6 rounded-2xl border border-[var(--correct)] bg-[var(--correct-bg)] p-6 text-center text-[var(--correct)]">
            <div className="text-lg font-bold">
              Đúng hết {ketQua.tong}/{ketQua.tong} câu 🎉
            </div>
          </div>
        )}
      </div>
    );
  }

  // ------------------------------ QUIZ ------------------------------
  if (!phien || !hienTai) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8">
        <p className="text-[var(--text-muted)]">Đang chuẩn bị câu hỏi...</p>
      </div>
    );
  }

  const cau = hienTai.cau;
  const chonObj = hienTai.lua_chon.find((o) => o.label === chonLabel);
  const dung = chonObj?.id === cau.dap_an;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="text-sm text-[var(--text-muted)]">{scopeLabel(phien.config.scope)}</div>
        <div className="flex items-center gap-4 text-sm">
          <span className="text-[var(--text-muted)]">
            Câu {phien.index + 1}/{phien.items.length}
          </span>
          <span className="font-semibold text-[var(--correct)]">Đúng {soDung}</span>
          <span className="font-semibold text-[var(--wrong)]">
            Sai {Math.max(0, soDaTraLoi - soDung)}
          </span>
        </div>
      </div>

      <div className="progress-track mb-2">
        <div
          className="progress-fill"
          style={{ width: `${((phien.index + (chonLabel ? 1 : 0)) / phien.items.length) * 100}%` }}
        />
      </div>
      <div className="mb-5 text-right text-xs text-[var(--text-muted)]">
        Tự động lưu · phím 1–4 hoặc A–D để chọn, Enter để sang câu kế
      </div>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-6 shadow-sm">
        <div className="mb-2 flex flex-wrap items-center gap-2 text-xs uppercase tracking-wide text-[var(--text-muted)]">
          <span>
            Nhóm {cau.so_nhom} · Phần {cau.phan}
          </span>
          {cau.nhan.map((t) => (
            <span
              key={t}
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide ${
                t === "TRỌNG TÂM" ? "bg-amber-100 text-amber-700" : "bg-rose-100 text-rose-700"
              }`}
            >
              {t}
            </span>
          ))}
        </div>

        <h2 className="text-xl font-semibold text-[var(--text)]">{cau.cau_hoi}</h2>

        {cau.code && cau.code.length > 0 ? (
          <pre className="code-block mt-4">{cau.code.join("\n")}</pre>
        ) : null}

        <div className="stagger mt-6 space-y-3" key={`${phien.index}-${cau.so_cau}`}>
          {hienTai.lua_chon.map((l) => {
            const isCorrect = l.id === cau.dap_an;
            const isPicked = chonLabel === l.label;
            const cls = !chonLabel
              ? "w-full text-left rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 hover:border-teal-500 hover:-translate-y-0.5 active:scale-[0.99] transition"
              : isCorrect
                ? "w-full text-left rounded-xl border px-4 py-3 bg-[var(--correct-bg)] text-[var(--correct)] border-[var(--correct)]"
                : isPicked
                  ? "w-full text-left rounded-xl border px-4 py-3 bg-[var(--wrong-bg)] text-[var(--wrong)] border-[var(--wrong)]"
                  : "w-full text-left rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 opacity-60";
            return (
              <button
                key={l.label}
                className={cls}
                onClick={() => chonDapAn(l.label)}
                disabled={!!chonLabel}
              >
                <span className="font-bold mr-2">{l.label}.</span>
                {l.noi_dung}
              </button>
            );
          })}
        </div>

        {chonLabel ? (
          <div className="pop-in mt-6 rounded-xl border border-[var(--border)] bg-[var(--bg-soft)] p-4">
            <div className="font-semibold text-[var(--text)]">
              {dung ? "✅ Đúng" : "❌ Sai"} — Đáp án: {hienTai.dap_an_label}
            </div>
            {cau.giai_thich ? (
              <p className="mt-2 text-sm text-[var(--text-muted)]">{cau.giai_thich}</p>
            ) : null}
            {cau.nguon ? (
              <p className="mt-2 text-xs text-[var(--text-muted)]">Nguồn ôn: {cau.nguon}</p>
            ) : null}
          </div>
        ) : null}

        <div className="mt-6 flex flex-wrap gap-3">
          <button className="btn-primary" onClick={cauKe} disabled={!chonLabel}>
            {laCauCuoi ? "Xem kết quả" : "Câu kế →"}
          </button>
          <button className="btn-soft" onClick={lamLai}>
            Làm lại
          </button>
          <button
            className="btn-soft"
            onClick={() => {
              setView("setup");
              setPhien(null);
            }}
          >
            Thoát
          </button>
        </div>
        {!chonLabel ? (
          <p className="mt-2 text-xs text-[var(--text-muted)]">
            Chọn một đáp án để xem giải thích và sang câu tiếp theo.
          </p>
        ) : null}
      </div>

      <div className="mt-4 text-center text-xs text-[var(--text-muted)]">
        Dữ liệu từ {boDe.meta.nguon} · {boDe.meta.tong_cau} câu
      </div>
    </div>
  );
}
