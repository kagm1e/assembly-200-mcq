"""Kiểm chứng độc lập: đọc lại docx gốc và so từng câu với data/questions.json."""
import json
import re
import sys
import unicodedata
from collections import Counter

import docx

sys.stdout.reconfigure(encoding="utf-8")

DOCX = r"E:\hk3\assembly\exam\200_Cau_Trac_Nghiem_Assembly.docx"
JSON = r"E:\hk3\assembly\web\data\questions.json"

loi: list[str] = []


def norm(s: str) -> str:
    s = unicodedata.normalize("NFC", s).replace("\u00a0", " ")
    return re.sub(r"\s+", " ", s).strip()


data = json.load(open(JSON, encoding="utf-8"))
qs = {int(q["so_cau"]): q for q in data["cau_hoi"]}

if len(qs) != 200:
    loi.append(f"Số câu trong JSON = {len(qs)}, cần 200")

doc = docx.Document(DOCX)

# Bảng đáp án (độc lập với parser)
key: dict[int, str] = {}
for t in doc.tables:
    for row in t.rows:
        for cell in row.cells:
            for m in re.finditer(r"(\d{1,3})\s*\.\s*([ABCD])\b", cell.text):
                n = int(m.group(1))
                if n in key and key[n] != m.group(2):
                    loi.append(f"Bảng đáp án mâu thuẫn ở câu {n}")
                key[n] = m.group(2)
if len(key) != 200:
    loi.append(f"Bảng đáp án có {len(key)} câu, cần 200")

# Duyệt paragraph theo thứ tự
cur: int | None = None
phien_options: dict[int, list[tuple[str, str]]] = {n: [] for n in qs}
phien_code: dict[int, list[str]] = {n: [] for n in qs}
phien_expl: dict[int, tuple[str, str]] = {}
seen_q: list[int] = []

for p in doc.paragraphs:
    style = p.style.name
    text = norm(p.text)
    if not text:
        continue

    if style == "MC Question":
        m = re.match(r"^Câu\s+(\d{1,3})\.\s*(.+)$", text, re.S)
        if not m:
            loi.append(f"Câu hỏi không đọc được: {text[:60]}")
            continue
        n = int(m.group(1))
        cur = n
        seen_q.append(n)
        body = m.group(2)
        tags = sorted(re.findall(r"\[(TRỌNG TÂM|DỄ NHẦM)\]", body))
        expected = norm(re.sub(r"\[(TRỌNG TÂM|DỄ NHẦM)\]", " ", body))
        q = qs.get(n)
        if not q:
            loi.append(f"Câu {n} có trong docx nhưng thiếu trong JSON")
            continue
        if q["cau_hoi"] != expected:
            loi.append(f"Câu {n}: lệch nội dung\n  docx: {expected!r}\n  json: {q['cau_hoi']!r}")
        if sorted(q["nhan"]) != tags:
            loi.append(f"Câu {n}: lệch nhãn {q['nhan']} != {tags}")
        continue

    if style == "MC Option":
        m = re.match(r"^([ABCD])\.\s*(.+)$", text, re.S)
        if not m or cur is None:
            loi.append(f"Phương án không đọc được: {text[:60]}")
            continue
        phien_options[cur].append((m.group(1), norm(m.group(2))))
        continue

    if style == "MC Code":
        if cur is None:
            loi.append("Đoạn mã không thuộc câu nào")
            continue
        phien_code[cur].extend([ln.rstrip() for ln in p.text.split("\n") if ln.strip()])
        continue

    if style == "MC Explanation":
        m = re.match(r"^(\d{1,3})\.\s*([ABCD])\.\s*(.+)$", text, re.S)
        if not m:
            loi.append(f"Giải thích không đọc được: {text[:60]}")
            continue
        phien_expl[int(m.group(1))] = (m.group(2), norm(m.group(3)))
        continue

if sorted(seen_q) != list(range(1, 201)):
    loi.append("Thứ tự/số câu trong docx không phải 1..200")

for n, q in qs.items():
    opts = phien_options[n]
    if [(o["id"], o["noi_dung"]) for o in q["lua_chon"]] != opts:
        loi.append(f"Câu {n}: lệch phương án\n  docx: {opts}\n  json: {q['lua_chon']}")
    if len(opts) != 4 or [o[0] for o in opts] != ["A", "B", "C", "D"]:
        loi.append(f"Câu {n}: docx không đủ 4 phương án A-D")
    code = q.get("code") or []
    if code != phien_code[n]:
        loi.append(f"Câu {n}: lệch đoạn mã\n  docx: {phien_code[n]}\n  json: {code}")
    expl = phien_expl.get(n)
    if not expl:
        loi.append(f"Câu {n}: thiếu giải thích trong docx")
    else:
        if expl[0] != q["dap_an"]:
            loi.append(f"Câu {n}: giải thích ghi {expl[0]} != đáp án {q['dap_an']}")
        if expl[1] != (q["giai_thich"] or ""):
            loi.append(f"Câu {n}: lệch giải thích\n  docx: {expl[1]!r}\n  json: {q['giai_thich']!r}")
    if key.get(n) != q["dap_an"]:
        loi.append(f"Câu {n}: đáp án JSON {q['dap_an']} != bảng {key.get(n)}")

# Trùng lặp chỉ để báo cáo, không phải lỗi
trung = [t for t, c in Counter(q["cau_hoi"] for q in qs.values()).items() if c > 1]

print(f"Docx: {len(seen_q)} câu · JSON: {len(qs)} câu · đáp án: {Counter(key.values())}")
print(f"Đoạn mã: {sum(1 for c in phien_code.values() if c)} câu · giải thích: {len(phien_expl)}")
print(f"Câu trùng nội dung (báo cáo): {len(trung)}")
print(f"LỖI: {len(loi)}")
for e in loi[:40]:
    print(" -", e)
if loi:
    sys.exit(1)
print("OK — toàn bộ câu hỏi, phương án, mã, đáp án và giải thích khớp 100% với docx.")
