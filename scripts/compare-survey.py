"""조사 엑셀(제품조사_배치1~4)과 data/products.json이 같은지 대조한다. 두 파일 모두 읽기만 한다.

실행: python scripts/compare-survey.py "엑셀이 있는 폴더"
"""
import json
import re
import sys
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
MAIN = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
LINK = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"
# 조사했지만 넣지 않기로 한 제품
EXCLUDED = {"DAL-09", "DAL-10"}
# 해외 영문 목록을 옮겨 적어 엑셀과 달리 "일부 확인"으로 넣은 제품
PARTIAL = {"BHB-03", "BHB-05", "BHB-06"}


def read_sheet(path, sheet_name):
    """시트 하나를 {열 이름: 값} 목록으로 읽는다"""
    with zipfile.ZipFile(path) as z:
        shared = []
        if "xl/sharedStrings.xml" in z.namelist():
            for item in ET.fromstring(z.read("xl/sharedStrings.xml")):
                shared.append("".join(t.text or "" for t in item.iter(MAIN + "t")))
        targets = {r.get("Id"): r.get("Target") for r in ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))}
        sheets = ET.fromstring(z.read("xl/workbook.xml")).iter(MAIN + "sheet")
        target = next(targets[s.get(LINK)] for s in sheets if s.get("name") == sheet_name)
        root = ET.fromstring(z.read("xl/" + target.lstrip("/").removeprefix("xl/")))
    rows = []
    for row in root.iter(MAIN + "row"):
        cells = {}
        for cell in row.iter(MAIN + "c"):
            value = cell.find(MAIN + "v")
            if cell.get("t") == "s":
                text = shared[int(value.text)]
            elif cell.get("t") == "inlineStr":
                text = "".join(t.text or "" for t in cell.iter(MAIN + "t"))
            else:
                text = value.text if value is not None else ""
            cells[re.match("[A-Z]+", cell.get("r")).group()] = text
        rows.append(cells)
    header, *body = rows
    return [{name: r.get(col, "") for col, name in header.items()} for r in body]


def known(value):
    return None if value in ("", "없음", "미확인") else value


files = sorted(Path(sys.argv[1]).glob("제품조사_배치*.xlsx"))
assert len(files) == 4, f"엑셀 4개가 있어야 해요. 찾은 것: {len(files)}개"
wanted, ingredients = {}, {}
for file in files:
    for p in read_sheet(file, "제품목록"):
        if p["범위"] == "이번 범위" and p["제품ID"] not in EXCLUDED:
            assert p["제품ID"] not in wanted, f"ID가 두 번 나와요: {p['제품ID']}"
            wanted[p["제품ID"]] = p
    for i in read_sheet(file, "전성분"):
        ingredients.setdefault(i["제품ID"], []).append(i)

products = json.loads(Path("data/products.json").read_text(encoding="utf-8"))["products"]
survey = {p["id"]: p for p in products if re.fullmatch(r"[A-Z]{3}-\d{2}", p["id"])}
problems = []
if set(survey) != set(wanted):
    problems.append(f"제품 목록이 달라요: {sorted(set(survey) ^ set(wanted))}")

total = 0
for id_, row in wanted.items():
    app = survey.get(id_)
    if app is None:
        continue
    rows = sorted(ingredients[id_], key=lambda i: int(i["순번"]))
    listed = [
        i["성분명(국문)"] + ("" if i["표시 함량(원문)"] == "미공개" else f"({i['표시 함량(원문)']})") for i in rows
    ]
    total += len(listed)
    checks = {
        "성분 개수": (len(app["ingredients"]), int(row["전성분 개수"])),
        "성분 이름, 순서, 함량": (app["ingredients"], listed),
        "정가": (app["regular_price"], float(row["정가(원)"])),
        "할인가": (app["sale_price"], float(row["할인가(원)"]) if known(row["할인가(원)"]) else None),
        "브랜드": (app["brand"], row["브랜드"]),
        "제품명": (app["name"], row["제품명"]),
        "종류": (app["type"], row["종류"]),
        "용량": (app["volume"], row["용량"] + row["단위"]),
        "제품 주소": (app["product_url"], row["제품 페이지 URL"]),
        "가격 확인일": (app["price_checked_at"], row["가격 확인일"]),
        "전성분 주소": (app["ingredient_source_url"], row["전성분 출처 URL"]),
        "전성분 확인일": (app["ingredient_checked_at"], row["전성분 확인일"]),
        "비고": (app["note"], known(row["비고"])),
        "확인 상태": (app["ingredient_status"], "일부 확인" if id_ in PARTIAL else row["전성분 상태"]),
    }
    problems += [f"{id_} {name}: 앱 {a!r} / 엑셀 {b!r}" for name, (a, b) in checks.items() if a != b]

print(f"엑셀 {len(files)}개, 제품 {len(wanted)}개, 성분 {total}줄을 대조했어요.")
print("\n".join(problems) if problems else "다른 곳이 없어요.")
sys.exit(1 if problems else 0)
