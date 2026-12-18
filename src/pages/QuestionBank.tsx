import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { boDe, countByNhom } from "../lib/data";

const COUNTS = countByNhom();

export default function QuestionBank() {
  const [params, setParams] = useSearchParams();
  const nhomParam = params.get("nhom");
  const nhom = nhomParam && /^\d+$/.test(nhomParam) ? Number(nhomParam) : 0;

  const [q, setQ] = useState("");
  const [hienDapAn, setHienDapAn] = useState(true);

  const loc = useMemo(() => {
    const tuKhoa = q.trim().toLowerCase();
    return boDe.cau_hoi.filter((item) => {
      if (nhom && item.so_nhom !== nhom) return false;
      if (!tuKhoa) return true;
      const blob = [
        item.cau_hoi,
        ...item.lua_chon.map((o) => o.noi_dung),
        item.giai_thich ?? "",
        ...(item.code ?? []),
      ]
        .join(" ")
        .toLowerCase();
      return blob.includes(tuKhoa);
    });
  }, [q, nhom]);

  const setNhom = (n: number) => {
    if (n === 0) setParams({});
    else setParams({ nhom: String(n) });
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h1 className="text-2xl font-bold text-[var(--text)]">Ngân hàng câu hỏi</h1>
        <label className="text-sm text-[var(--text-muted)]">
          Nhóm{" "}
          <select
            value={nhom}
            onChange={(e) => setNhom(Number(e.target.value))}
            className="ml-1 max-w-[16rem] rounded-lg border border-[var(--border)] bg-[var(--bg-card)] px-2 py-1.5 text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
          >
            <option value={0}>Tất cả (200 câu)</option>
            {boDe.nhom.map((n) => (
              <option key={n.so_nhom} value={n.so_nhom}>
                {n.so_nhom}. {n.ten_nhom} ({COUNTS[n.so_nhom]} câu)
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Tìm trong câu hỏi, phương án, giải thích..."
          className="min-w-0 flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3.5 py-2 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
        />
        <label className="flex cursor-pointer items-center gap-2 text-sm text-[var(--text-muted)]">
          <input
            type="checkbox"
            checked={hienDapAn}
            onChange={(e) => setHienDapAn(e.target.checked)}
            className="h-4 w-4 accent-teal-600"
          />
          Hiện đáp án
        </label>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-sm text-[var(--text-muted)]">
        <span>
          {loc.length}/{boDe.cau_hoi.length} câu
          {nhom ? ` · nhóm ${nhom}` : ""}
          {q.trim() ? ` · khớp "${q.trim()}"` : ""}
        </span>
        <Link to={nhom ? `/quiz?nhom=${nhom}` : "/quiz"} className="chip-link">
          Luyện tập {nhom ? "nhóm này" : "toàn bộ"}
        </Link>
      </div>

      <div className="fade-in space-y-4">
        {loc.length === 0 ? (
          <p className="text-[var(--text-muted)]">Không có câu hỏi nào khớp.</p>
        ) : null}

        {loc.map((item) => (
          <div
            key={item.id}
            className="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-5 shadow-sm"
          >
            <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-wide text-[var(--text-muted)]">
              <span>
                Câu {item.so_cau} · Nhóm {item.so_nhom} · Phần {item.phan}
              </span>
              {item.nhan.map((t) => (
                <span
                  key={t}
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide ${
                    t === "TRỌNG TÂM"
                      ? "bg-amber-100 text-amber-700"
                      : "bg-rose-100 text-rose-700"
                  }`}
                >
                  {t}
                </span>
              ))}
            </div>

            <div className="mt-1.5 font-semibold text-[var(--text)]">{item.cau_hoi}</div>

            {item.code && item.code.length > 0 ? (
              <pre className="code-block mt-3">{item.code.join("\n")}</pre>
            ) : null}

            <ul className="mt-3 space-y-1.5 text-sm">
              {item.lua_chon.map((o) => {
                const isCorrect = hienDapAn && o.id === item.dap_an;
                return (
                  <li
                    key={o.id}
                    className={
                      isCorrect
                        ? "rounded-lg bg-[var(--correct-bg)] px-2.5 py-1 text-[var(--correct)]"
                        : "px-2.5 py-1 text-[var(--text)]"
                    }
                  >
                    <span className="font-bold mr-1.5">{o.id}.</span>
                    {o.noi_dung}
                    {isCorrect ? <span className="ml-2 font-semibold">✓</span> : null}
                  </li>
                );
              })}
            </ul>

            {hienDapAn ? (
              <div className="mt-3 border-t border-[var(--border)] pt-3 text-sm text-[var(--text-muted)]">
                <div>
                  <span className="font-semibold text-[var(--text)]">Đáp án: {item.dap_an}</span>
                  {item.giai_thich ? <> — {item.giai_thich}</> : null}
                </div>
                {item.nguon ? <div className="mt-1 text-xs">Nguồn ôn: {item.nguon}</div> : null}
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
