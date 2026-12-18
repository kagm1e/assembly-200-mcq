import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-16 text-center">
      <h1 className="text-3xl font-bold text-[var(--text)]">404</h1>
      <p className="mt-2 text-[var(--text-muted)]">Không tìm thấy trang này.</p>
      <Link to="/" className="btn-primary inline-block mt-6">
        Về trang chủ
      </Link>
    </div>
  );
}
