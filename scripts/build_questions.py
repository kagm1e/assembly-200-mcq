import json, re, sys, unicodedata
from collections import Counter
import docx
from docx.table import Table
from docx.text.paragraph import Paragraph
from docx.oxml.ns import qn

sys.stdout.reconfigure(encoding="utf-8")

SRC = r"E:\hk3\assembly\exam\200_Cau_Trac_Nghiem_Assembly.docx"
OUT = r"E:\hk3\assembly\web\data\questions.json"
META = r"E:\hk3\assembly\web\data\sections.json"


def norm(s: str) -> str:
    s = unicodedata.normalize("NFC", s)
    s = s.replace("\u00a0", " ")
    s = re.sub(r"[ \t]+", " ", s)
    return s.strip()


def iter_blocks(doc):
    for child in doc.element.body.iterchildren():
        if child.tag == qn("w:p"):
            yield Paragraph(child, doc)
        elif child.tag == qn("w:tbl"):
            yield Table(child, doc)


doc = docx.Document(SRC)

answers = {}
for table in doc.tables:
    for row in table.rows:
        for cell in row.cells:
            for m in re.finditer(r"(\d{1,3})\.\s*([ABCD])\b", cell.text):
                answers[int(m.group(1))] = m.group(2)

part = None
section_no = None
section_title = None
section_source = None
sections = {}
questions = []
cur = None
expls = {}

for block in iter_blocks(doc):
    if isinstance(block, Table):
        continue
    p = block
    style = p.style.name
    text = norm(p.text)
    if not text:
        continue

    if style == "Heading 1":
        if text.upper().startswith("PHẦN A"):
            part = "A"
        elif text.upper().startswith("PHẦN B"):
            part = "B"
        elif text.upper().startswith("PHẦN C"):
            part = "C"
        elif text.upper().startswith("PHẦN D"):
            part = "D"
        continue

    if style == "Heading 2":
        # Phần D lặp lại đúng tiêu đề các nhóm -> chỉ lấy tiêu đề trong Phần A/B.
        if part not in ("A", "B"):
            continue
        m = re.match(r"^(\d{1,2})\.\s*(.+?)(?:\s*\((\d+)\s*[–-]\s*(\d+)\))?$", text)
        if m:
            n = int(m.group(1))
            if n in sections:
                raise SystemExit(f"Trùng số nhóm {n}")
            section_no = n
            section_title = m.group(2).strip()
            sections[n] = {
                "so_nhom": n,
                "ten_nhom": section_title,
                "part": part,
                "tu_cau": int(m.group(3)) if m.group(3) else None,
                "den_cau": int(m.group(4)) if m.group(4) else None,
            }
        continue

    if style == "MC Source":
        section_source = text.replace("Nguồn ôn tập:", "").strip()
        if section_no:
            sections[section_no]["nguon"] = section_source
        continue

    if style == "MC Question":
        m = re.match(r"^Câu\s+(\d{1,3})\.\s*(.+)$", text, re.S)
        if not m:
            raise SystemExit(f"Bad question line: {text[:80]}")
        n = int(m.group(1))
        body = m.group(2).strip()
        tags = re.findall(r"\[(TRỌNG TÂM|DỄ NHẦM)\]", body)
        clean = re.sub(r"\s*\[(TRỌNG TÂM|DỄ NHẦM)\]\s*", " ", body).strip()
        clean = re.sub(r"\s{2,}", " ", clean)
        cur = {
            "so_cau": n,
            "id": f"C{n:03d}",
            "phan": part,
            "so_nhom": section_no,
            "ten_nhom": section_title,
            "cau_hoi": clean,
            "nhan": tags,
            "code": None,
            "lua_chon": [],
            "dap_an": None,
            "giai_thich": None,
            "nguon": None,
        }
        questions.append(cur)
        continue

    if style == "MC Code":
        if cur is None:
            raise SystemExit("Code without question")
        lines = [ln.rstrip() for ln in text.split("\n")]
        if cur["code"]:
            cur["code"].extend(lines)
        else:
            cur["code"] = lines
        continue

    if style == "MC Option":
        m = re.match(r"^([ABCD])\.\s*(.+)$", text, re.S)
        if not m:
            raise SystemExit(f"Bad option: {text[:80]}")
        if cur is None:
            raise SystemExit("Option without question")
        cur["lua_chon"].append({"id": m.group(1), "noi_dung": m.group(2).strip()})
        continue

    if style == "MC Explanation":
        m = re.match(r"^(\d{1,3})\.\s*([ABCD])\.\s*(.+)$", text, re.S)
        if not m:
            raise SystemExit(f"Bad explanation: {text[:80]}")
        expls[int(m.group(1))] = {
            "letter": m.group(2),
            "text": m.group(3).strip(),
        }
        continue

# attach answers / explanations / sources
for q in questions:
    n = q["so_cau"]
    q["dap_an"] = answers.get(n)
    e = expls.get(n)
    q["giai_thich"] = e["text"] if e else None
    q["giai_thich_letter"] = e["letter"] if e else None
    if q["so_nhom"] and q["so_nhom"] in sections:
        q["nguon"] = sections[q["so_nhom"]].get("nguon")

# ---------------- validation ----------------
errors = []
if len(questions) != 200:
    errors.append(f"question count {len(questions)}")
nums = [q["so_cau"] for q in questions]
if nums != list(range(1, 201)):
    errors.append("question numbers not sequential 1..200")

for q in questions:
    n = q["so_cau"]
    ids = [o["id"] for o in q["lua_chon"]]
    if ids != ["A", "B", "C", "D"]:
        errors.append(f"Q{n}: options {ids}")
    if q["dap_an"] not in ids:
        errors.append(f"Q{n}: answer {q['dap_an']} not in {ids}")
    if not q["giai_thich"]:
        errors.append(f"Q{n}: missing explanation")
    if q["giai_thich_letter"] != q["dap_an"]:
        errors.append(f"Q{n}: explanation letter {q['giai_thich_letter']} != key {q['dap_an']}")
    for o in q["lua_chon"]:
        if not o["noi_dung"]:
            errors.append(f"Q{n}{o['id']}: empty option")

# duplicate option text inside a question
for q in questions:
    texts = [o["noi_dung"] for o in q["lua_chon"]]
    if len(set(texts)) != len(texts):
        errors.append(f"Q{q['so_cau']}: duplicate option text")

# letter references inside question/option text (would break on shuffle)
ref_pat = re.compile(r"(Cả|và|hoặc|đáp án|phương án|lựa chọn|mục|ý)\s+([ABCD])\b")
refs = []
for q in questions:
    for field in ("cau_hoi",):
        for m in ref_pat.finditer(q[field]):
            refs.append((q["so_cau"], field, m.group(0)))
    for o in q["lua_chon"]:
        for m in ref_pat.finditer(o["noi_dung"]):
            refs.append((q["so_cau"], o["id"], m.group(0)))

print("questions:", len(questions))
print("answer key:", Counter(q["dap_an"] for q in questions))
print("letter references:", len(refs), refs[:20])
print("code questions:", sum(1 for q in questions if q["code"]))
print("errors:", len(errors))
for e in errors[:30]:
    print("  -", e)
print("sections:", json.dumps(sections, ensure_ascii=False, indent=1)[:1200])

if errors:
    raise SystemExit(1)

import os
os.makedirs(os.path.dirname(OUT), exist_ok=True)
payload = {
    "meta": {
        "ten_bo": "200 câu trắc nghiệm Assembly",
        "mon": "Assembly Language for x86 Processors (IA-32, MASM, Irvine32)",
        "nguon": "200_Cau_Trac_Nghiem_Assembly.docx",
        "tong_cau": len(questions),
        "so_nhom": len(sections),
        "giao_trinh": "Assembly Language for x86 Processors, 7th edition (Kip R. Irvine, 2014)",
    },
    "nhom": [sections[k] for k in sorted(sections)],
    "cau_hoi": questions,
}
with open(OUT, "w", encoding="utf-8") as f:
    json.dump(payload, f, ensure_ascii=False, indent=1)
with open(META, "w", encoding="utf-8") as f:
    json.dump({"nhom": payload["nhom"], "meta": payload["meta"]}, f, ensure_ascii=False, indent=1)
print("wrote", OUT, os.path.getsize(OUT), "bytes")
