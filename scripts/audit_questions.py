"""Audit toàn bộ 200 câu: cấu trúc, dấu hiệu bất thường, phân bố đáp án."""
import json
import re
import sys
from collections import Counter

sys.stdout.reconfigure(encoding="utf-8")

DATA = r"E:\hk3\assembly\web\data\questions.json"
d = json.load(open(DATA, encoding="utf-8"))
qs = d["cau_hoi"]
nhom = d["nhom"]

loi, canh_bao = [], []

# 1. Cấu trúc
if len(qs) != 200:
    loi.append(f"tổng số câu = {len(qs)}")
if len({q["so_cau"] for q in qs}) != len(qs):
    loi.append("trùng số câu")
for q in qs:
    n = q["so_cau"]
    if len(q["lua_chon"]) != 4:
        loi.append(f"câu {n}: {len(q['lua_chon'])} phương án")
    if [o["id"] for o in q["lua_chon"]] != ["A", "B", "C", "D"]:
        loi.append(f"câu {n}: id phương án sai")
    if q["dap_an"] not in "ABCD":
        loi.append(f"câu {n}: đáp án {q['dap_an']}")
    if not q["cau_hoi"].strip():
        loi.append(f"câu {n}: câu hỏi rỗng")
    if not q["giai_thich"]:
        loi.append(f"câu {n}: thiếu giải thích")
    if q["giai_thich_letter"] != q["dap_an"]:
        loi.append(f"câu {n}: letter giải thích lệch")
    if any(not o["noi_dung"].strip() for o in q["lua_chon"]):
        loi.append(f"câu {n}: phương án rỗng")
    texts = [o["noi_dung"] for o in q["lua_chon"]]
    if len(set(texts)) != 4:
        loi.append(f"câu {n}: phương án trùng chữ")
    if len(q["cau_hoi"]) < 8:
        canh_bao.append(f"câu {n}: câu hỏi rất ngắn: {q['cau_hoi']!r}")
    if not q["nguon"]:
        canh_bao.append(f"câu {n}: thiếu nguồn ôn")

# 2. Nhóm: dải câu phải liên tục, số câu khớp
for s in nhom:
    got = [q["so_cau"] for q in qs if q["so_nhom"] == s["so_nhom"]]
    want = list(range(s["tu_cau"], s["den_cau"] + 1))
    if sorted(got) != want:
        loi.append(f"nhóm {s['so_nhom']}: dải câu lệch ({min(got) if got else '-'}..{max(got) if got else '-'})")

# 3. Phân bố đáp án theo nhóm và toàn bộ
print("Phân bố đáp án toàn bộ:", dict(Counter(q["dap_an"] for q in qs)))
print("\nTheo nhóm:")
for s in nhom:
    sub = [q for q in qs if q["so_nhom"] == s["so_nhom"]]
    c = Counter(q["dap_an"] for q in sub)
    mx, mn = max(c.values()), min([c[l] for l in "ABCD"])
    print(f"  nhóm {s['so_nhom']:>2} ({len(sub)} câu): {dict(sorted(c.items()))}  lệch {mx - mn}")

# 4. Phương án "gộp" dễ lộ đáp án
GOP = re.compile(r"^(Cả|Tất cả|Cả hai|Cả ba|A và B|B và C|Cả A|Cả B|Cả C|Cả D)\b", re.I)
for q in qs:
    if any(GOP.match(o["noi_dung"]) for o in q["lua_chon"]):
        canh_bao.append(f"câu {q['so_cau']}: có phương án gộp: " + " | ".join(o["noi_dung"] for o in q["lua_chon"] if GOP.match(o["noi_dung"])))

# 5. Tham chiếu chữ cái trong nội dung
REF = re.compile(r"(đáp án|phương án|lựa chọn)\s+([ABCD])\b", re.I)
for q in qs:
    blob = q["cau_hoi"] + " " + " ".join(o["noi_dung"] for o in q["lua_chon"])
    m = REF.search(blob)
    if m:
        canh_bao.append(f"câu {q['so_cau']}: nhắc chữ cái đáp án ({m.group(0)})")

# 6. Đáp án đúng quá dài / quá ngắn so với phần còn lại (dấu hiệu lộ)
for q in qs:
    lens = {o["id"]: len(o["noi_dung"]) for o in q["lua_chon"]}
    correct = lens[q["dap_an"]]
    others = [v for k, v in lens.items() if k != q["dap_an"]]
    if correct >= 2 * max(others) and correct > 80:
        canh_bao.append(f"câu {q['so_cau']}: đáp án dài gấp đôi phương án khác ({correct} vs {others})")
    if correct <= 0.4 * min(others):
        canh_bao.append(f"câu {q['so_cau']}: đáp án ngắn bất thường ({correct} vs {others})")

# 7. Câu có code: kiểm tra không rỗng, không lẫn văn xuôi
for q in qs:
    if q["code"]:
        for line in q["code"]:
            if not line.strip():
                loi.append(f"câu {q['so_cau']}: dòng code rỗng")
        if any(re.search(r"[àáảãạăâđêôơư]", " ".join(q["code"]), re.I) for _ in [0]):
            canh_bao.append(f"câu {q['so_cau']}: code có ký tự tiếng Việt")

# 8. Trùng lặp phương án giữa các câu (báo cáo)
all_opts = Counter(o["noi_dung"] for q in qs for o in q["lua_chon"])
trung = {k: v for k, v in all_opts.items() if v > 1 and len(k) > 25}
print(f"\nPhương án dài trùng nhau giữa các câu: {len(trung)}")

# 9. Trùng câu hỏi gần nghĩa (chuẩn hoá)
def norm(s):
    return re.sub(r"[^a-z0-9à-ỹ ]", "", s.lower())

seen = {}
for q in qs:
    k = norm(q["cau_hoi"])
    seen.setdefault(k, []).append(q["so_cau"])
dup = {k: v for k, v in seen.items() if len(v) > 1}
print(f"Câu hỏi trùng nguyên văn: {len(dup)}")
for k, v in dup.items():
    canh_bao.append(f"câu trùng nội dung: {v}")

# 10. Nhãn
print("Nhãn:", dict(Counter(t for q in qs for t in q["nhan"])))
for q in qs:
    if q["nhan"] and not set(q["nhan"]) <= {"TRỌNG TÂM", "DỄ NHẦM"}:
        loi.append(f"câu {q['so_cau']}: nhãn lạ {q['nhan']}")

print(f"\nLỖI: {len(loi)}")
for e in loi:
    print("  ✗", e)
print(f"CẢNH BÁO: {len(canh_bao)}")
for w in canh_bao:
    print("  !", w)
sys.exit(1 if loi else 0)
