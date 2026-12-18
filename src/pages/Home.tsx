import { Link } from "react-router-dom";
import { boDe, countByNhom, countCode, countByNhan } from "../lib/data";
import { getCauSai } from "../lib/quiz";

export default function Home() {
  const counts = countByNhom();
  const soCauSai = getCauSai().length;

  const features = [
    {
      to: "/quiz",
      icon: "📝",
      title: "Luyện tập",
      sub: "200 câu, đảo thứ tự",
      tint: "bg-teal-100 text-teal-700",
    },
    {
      to: "/quiz?mode=quick",
      icon: "⚡",
      title: "Thi nhanh",
      sub: "20 câu ngẫu nhiên",
      tint: "bg-amber-100 text-amber-700",
    },
    {
      to: "/questions",
      icon: "🔍",
      title: "Ngân hàng câu hỏi",
      sub: "Tra toàn bộ + giải thích",
      tint: "bg-sky-100 text-sky-700",
    },
    {
      to: "/quiz?mode=wrong",
      icon: "🎯",
      title: "Ôn câu sai",
      sub: soCauSai > 0 ? `${soCauSai} câu đã làm sai` : "Chưa có câu sai",
      tint: "bg-rose-100 text-rose-700",
    },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <header className="hero-panel mb-8 p-6 sm:p-8">
        <div className="relative flex items-start gap-4 sm:gap-5">
          <span className="brand-logo brand-logo--lg hidden sm:grid" aria-hidden="true">
            <span className="brand-logo__letter">A</span>
          </span>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold tracking-tight text-[var(--text)] sm:text-3xl">
              Assembly IA-32 — 200 câu trắc nghiệm
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[var(--text-muted)] sm:text-base">
              Ôn thi Assembly Language for x86 Processors (MASM, Irvine32) · nội dung 100% lấy từ
              file đề gốc, kèm đáp án và giải thích.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="stat-chip">{boDe.meta.tong_cau} câu</span>
              <span className="stat-chip">{boDe.meta.so_nhom} nhóm</span>
              <span className="stat-chip">2 phần</span>
              <span className="stat-chip">{countCode()} đoạn mã</span>
              <span className="stat-chip">{countByNhan("TRỌNG TÂM")} câu trọng tâm</span>
            </div>
          </div>
        </div>
      </header>

      <section className="stagger mb-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {features.map((f) => (
          <Link
            key={f.to}
            to={f.to}
            className="lift group rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-5 shadow-sm"
          >
            <div className={`flex h-11 w-11 items-center justify-center rounded-xl text-xl ${f.tint}`}>
              {f.icon}
            </div>
            <div className="mt-3 font-semibold text-[var(--text)]">{f.title}</div>
            <div className="text-sm text-[var(--text-muted)]">{f.sub}</div>
            <div className="mt-3 text-xs font-semibold text-[var(--primary)] opacity-70 transition group-hover:translate-x-0.5 group-hover:opacity-100">
              Mở ngay →
            </div>
          </Link>
        ))}
      </section>

      <section className="mb-10 rounded-2xl border border-[var(--border)] bg-[var(--bg-soft)] p-5 text-sm text-[var(--text-muted)]">
        <span className="font-semibold text-[var(--text)]">Cách luyện:</span> mỗi lượt làm, thứ tự
        câu được đảo ngẫu nhiên, các phương án cũng được xáo, và đáp án đúng được chia đều cho
        A/B/C/D (không quá 2 câu liên tiếp cùng một vị trí) để không thể đoán theo vị trí.
      </section>

      <section>
        <h2 className="mb-4 text-xl font-semibold text-[var(--text)]">Các nhóm câu hỏi</h2>
        <div className="stagger space-y-3">
          {boDe.nhom.map((n) => {
            const count = counts[n.so_nhom] ?? 0;
            return (
              <div
                key={n.so_nhom}
                className="lift rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <span className="font-bold text-[var(--text)]">
                      {n.so_nhom}. {n.ten_nhom}
                    </span>
                    <span className="ml-2 text-sm text-[var(--text-muted)]">
                      Phần {n.part} · câu {n.tu_cau}–{n.den_cau}
                    </span>
                  </div>
                  <div className="text-sm text-[var(--text-muted)]">{count} câu</div>
                </div>
                {n.nguon ? (
                  <p className="mt-2 text-xs text-[var(--text-muted)]">Nguồn: {n.nguon}</p>
                ) : null}
                <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                  <Link to={`/quiz?nhom=${n.so_nhom}`} className="chip-link">
                    Luyện nhóm này
                  </Link>
                  <Link to={`/questions?nhom=${n.so_nhom}`} className="chip-link">
                    Xem câu hỏi
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
