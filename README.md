# Assembly IA-32 — 200 câu trắc nghiệm

**Web online: https://kagm1e.github.io/assembly-200-mcq/**

Web ôn thi **Assembly Language for x86 Processors (IA-32, MASM, Irvine32)**. Toàn bộ nội dung lấy
nguyên văn từ file đề gốc:

```
E:\hk3\assembly\exam\200_Cau_Trac_Nghiem_Assembly.docx
```

Chỉ gồm **phần trắc nghiệm** (200 câu / 11 nhóm / 2 phần), kèm đáp án và giải thích của từng câu.
Giao diện dùng lại đúng khung của web KTCT trước đó (hero panel, logo chữ, 3 theme, nav tab, thẻ nổi,
progress bar, nút `btn-primary` / `btn-soft`).

## Tính năng

- **Luyện tập**: chọn phạm vi (toàn bộ 200 / phần A / phần B / từng nhóm), số câu mỗi lượt
  (10 / 20 / 30 / 50 / tất cả).
- **Đảo thứ tự câu** mỗi lượt (bật mặc định).
- **Xáo phương án** và **cân bằng vị trí đáp án đúng**: trong một lượt, A/B/C/D xuất hiện lệch nhau
  tối đa 1 lần và không có 3 câu liên tiếp cùng một vị trí → không đoán được theo thói quen.
- **Phản hồi ngay** sau khi chọn: đúng/sai, đáp án đúng, giải thích gốc, nguồn ôn của nhóm.
- **Đoạn mã Assembly** hiển thị trong khối `pre` riêng (6 câu có code).
- **Tự lưu lượt đang làm** (localStorage) — mở lại có banner "Có lượt làm dở" để tiếp tục đúng câu.
- **Kết quả**: % đúng, bảng theo nhóm, danh sách câu sai kèm đáp án + giải thích.
- **Ôn câu sai**: lưu các câu đã chọn sai; câu nào làm đúng lại thì tự gỡ khỏi danh sách.
- **Ngân hàng câu hỏi**: lọc theo nhóm, tìm kiếm trong câu hỏi/phương án/giải thích/mã, ẩn–hiện đáp án.
- **Bàn phím**: `1–4` hoặc `A–D` chọn đáp án, `Enter` / `→` sang câu kế.
- 3 theme **Sáng / Tối / Sepia**, lưu lựa chọn.

## Dữ liệu và kiểm chứng

`data/questions.json` được sinh trực tiếp từ docx (giữ nguyên thứ tự câu, nội dung câu hỏi, 4 phương án,
đáp án lấy từ bảng "PHẦN C", giải thích lấy từ "PHẦN D", nguồn ôn lấy từ dòng `MC Source` của từng nhóm).

```bash
python scripts/build_questions.py    # docx -> data/questions.json + data/sections.json
python scripts/verify_questions.py   # đọc lại docx, so từng câu/phương án/mã/đáp án/giải thích
```

Kết quả kiểm chứng hiện tại:

```
Docx: 200 câu · JSON: 200 câu · đáp án: {'A': 50, 'B': 50, 'C': 50, 'D': 50}
Đoạn mã: 6 câu · giải thích: 200
LỖI: 0
OK — toàn bộ câu hỏi, phương án, mã, đáp án và giải thích khớp 100% với docx.
```

Lưu ý: đáp án trong đề gốc vốn đã chia đều 50/50/50/50. Việc "cân bằng" của web là **cân bằng lại
vị trí hiển thị cho từng lượt làm**, sau khi đã xáo phương án, để một lượt 10 câu không rơi vào
kiểu 6 câu A liên tiếp.

## Chạy

```bash
cd E:\hk3\assembly\web
npm install
npm run dev        # http://localhost:5173
npm run build      # -> dist/
npm run preview    # http://localhost:4173
```

Bản build cho GitHub Pages dùng base `/assembly-200-mcq/`:

```bash
npm run build:pages
```

## Deploy

Repo public: **https://github.com/kagm1e/assembly-200-mcq** · Pages bật ở chế độ *GitHub Actions*
(`build_type: workflow`). Workflow `.github/workflows/deploy-pages.yml` tự chạy mỗi lần push `main`:

1. `npm ci`
2. `npm run build:pages` (base `/assembly-200-mcq/`)
3. `actions/upload-pages-artifact` → `actions/deploy-pages`

Link sống: **https://kagm1e.github.io/assembly-200-mcq/**. Vì app dùng `HashRouter`, mọi deep link
(`#/quiz?nhom=6`, `#/questions`) chạy trực tiếp trên Pages mà không cần rewrite rule.

## Cấu trúc

| Vị trí | Nội dung |
|---|---|
| `data/questions.json` | 200 câu: câu hỏi, code, 4 phương án, đáp án, giải thích, nguồn, nhãn |
| `data/sections.json` | 11 nhóm + nguồn ôn tập |
| `scripts/build_questions.py` | Sinh dữ liệu từ docx, có assertion chặn dữ liệu sai |
| `scripts/verify_questions.py` | Kiểm chứng độc lập với docx (exit 1 nếu lệch) |
| `src/lib/quiz.ts` | Xáo đề, cân bằng đáp án, chấm điểm, lưu lượt/câu sai/lịch sử |
| `src/pages/Home.tsx` | Trang chủ: thống kê, 4 lối vào, danh sách nhóm |
| `src/pages/Quiz.tsx` | Thiết lập → làm bài → kết quả, phím tắt, tự lưu |
| `src/pages/QuestionBank.tsx` | Tra cứu 200 câu, lọc nhóm, tìm kiếm |
| `src/components/Layout.tsx` | Header, nav, theme, footer |
| `src/index.css` | Theme sáng/tối/sepia + animation + khối mã |

## Đã kiểm thử

- `verify_questions.py`: 0 lỗi (nội dung, phương án, mã, đáp án, giải thích khớp docx).
- E2E Playwright: chọn đúng toàn bộ → 100%; chọn sai toàn bộ → 0% và liệt kê đủ câu sai;
  phân bố đáp án 20 câu = 5/5/5/5, 10 câu = 3/3/2/2, không có 3 câu liên tiếp trùng vị trí;
  phím tắt, tự lưu/tiếp tục lượt dở, lọc + tìm kiếm ngân hàng, đổi theme đều chạy, không có lỗi console.
- Ảnh kiểm tra giao diện: `.shots/` (desktop, mobile, câu có code, kết quả).

## Rà soát toàn bộ 200 câu (một lượt)

Chạy thêm audit cấu trúc và soát nội dung độc lập trên toàn bộ đề:

```bash
python scripts/audit_questions.py
```

Kết quả audit:

```
Phân bố đáp án toàn bộ: {'A': 50, 'B': 50, 'C': 50, 'D': 50}
Phương án dài trùng nhau giữa các câu: 0
Câu hỏi trùng nguyên văn: 0
Nhãn: {'TRỌNG TÂM': 69, 'DỄ NHẦM': 49}
LỖI: 0
```

Audit kiểm tra: đủ 200 câu không trùng số, mỗi câu đúng 4 phương án A–D, đáp án nằm trong
phương án, giải thích khớp chữ cái đáp án, không có phương án rỗng/trùng chữ, dải câu từng nhóm
liên tục, nhãn hợp lệ, code không rỗng. 15 cảnh báo còn lại đều là **false positive** của heuristic
"phương án gộp" (ví dụ "Cả 32 bit đều bị xóa" là phương án nhiễu bình thường) và heuristic độ dài.

Soát nội dung chuyên môn: 200 câu được chia 4 phần (Q1–50, Q51–100, Q101–150, Q151–200) và kiểm tra
độc lập từng câu về đáp án, phương án nhiễu, giải thích và tính đúng của đoạn mã. Kết quả: **không có
câu nào sai đáp án hay mâu thuẫn giải thích**. Các câu có code đã được truy vết thủ công:

- Q57: `INC` ghi đè ZF của `CMP` → B đúng.
- Q68: chỉ cộng các số chẵn 10+8+6+4+2 = 30 → C đúng.
- Q83: `PUSH EAX` / `POP EAX` làm mất tổng → B đúng.
- Q149: `LOOP` chạy 4 lần → A đúng. Q150: tổng 4+3+2+1 = 10 → B đúng.
- Q158 và các câu tính toán Q121–Q140 (cờ, SHL/SHR/SAR/ROL, ADD/ADC, SUB/SBB, IDIV) khớp đáp án.

Lưu ý: phân bố đáp án **theo từng nhóm trong đề gốc** không đều (ví dụ nhóm 6 không có C, nhóm 7 có
9 câu B), nhưng web không dùng vị trí gốc — mỗi lượt làm đều xáo phương án và cân bằng lại A/B/C/D,
nên người học không thể đoán theo vị trí.
