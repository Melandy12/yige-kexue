# -*- coding: utf-8 -*-
"""一格科学 · XML 源 → docx

XML 语法与飞书文档导入格式一致：
  <title>  <p>  <h1 seq="auto">  <h2>  <table><thead><tbody>
  <img path="@./x.png" width="760" caption="图 1 ..."/>
  行内：<b>  <code>  <br/>  <ul><li>

用法：
  python build_docx.py <源.xml> <输出.docx> [图片目录]
"""
import os
import sys
import xml.etree.ElementTree as ET

from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

CN_BODY = "宋体"
CN_HEAD = "微软雅黑"
MONO = "Consolas"
BLUE_H1 = "1F5FA9"
BLUE_H2 = "2A6DB5"
INK = "1F2A33"
GREY = "5C6B79"
HEAD_FILL = "EEF2F6"
GREY_FILL = "F5F7F9"


# ---------- 基础 ----------
def cn(run, name=CN_BODY, size=10.5, bold=False, color=None, mono=False):
    run.font.name = MONO if mono else name
    rpr = run._element.get_or_add_rPr()
    rf = rpr.find(qn("w:rFonts"))
    if rf is None:
        rf = OxmlElement("w:rFonts")
        rpr.append(rf)
    ea = MONO if mono else name
    rf.set(qn("w:eastAsia"), ea)
    rf.set(qn("w:ascii"), ea)
    rf.set(qn("w:hAnsi"), ea)
    run.font.size = Pt(size)
    run.font.bold = bold
    if color:
        run.font.color.rgb = RGBColor.from_string(color)
    return run


def shade(cell, fill):
    tcpr = cell._tc.get_or_add_tcPr()
    el = OxmlElement("w:shd")
    el.set(qn("w:val"), "clear")
    el.set(qn("w:color"), "auto")
    el.set(qn("w:fill"), fill)
    tcpr.append(el)


def cell_margins(table, top=52, bottom=52, left=100, right=100):
    tblpr = table._tbl.tblPr
    mar = OxmlElement("w:tblCellMar")
    for tag, val in (("top", top), ("left", left), ("bottom", bottom), ("right", right)):
        el = OxmlElement("w:" + tag)
        el.set(qn("w:w"), str(val))
        el.set(qn("w:type"), "dxa")
        mar.append(el)
    tblpr.append(mar)


def cell_borders(cell, color="B7C4CD"):
    tcpr = cell._tc.get_or_add_tcPr()
    borders = OxmlElement("w:tcBorders")
    for edge in ("top", "left", "bottom", "right"):
        el = OxmlElement("w:" + edge)
        el.set(qn("w:val"), "single")
        el.set(qn("w:sz"), "4")
        el.set(qn("w:space"), "0")
        el.set(qn("w:color"), color)
        borders.append(el)
    tcpr.append(borders)


def keep_with_next(par):
    par.paragraph_format.keep_with_next = True


def page_number(par):
    run = par.add_run()
    f1 = OxmlElement("w:fldChar")
    f1.set(qn("w:fldCharType"), "begin")
    it = OxmlElement("w:instrText")
    it.set(qn("xml:space"), "preserve")
    it.text = "PAGE"
    f2 = OxmlElement("w:fldChar")
    f2.set(qn("w:fldCharType"), "end")
    run._r.append(f1)
    run._r.append(it)
    run._r.append(f2)
    cn(run, CN_BODY, 9, color=GREY)


# ---------- 行内 ----------
def inline_runs(elem, **base):
    """把元素的混合内容摊成 [(文本, 是否粗体, 是否等宽)]"""
    out = []

    def walk(node, bold, mono):
        if node.text:
            out.append((node.text, bold, mono))
        for ch in node:
            if ch.tag == "br":
                out.append(("\n", bold, mono))
            elif ch.tag == "b":
                walk(ch, True, mono)
            elif ch.tag == "code":
                walk(ch, bold, True)
            else:
                walk(ch, bold, mono)
            if ch.tail:
                out.append((ch.tail, bold, mono))

    walk(elem, base.get("bold", False), False)
    return out


def write_runs(par, pieces, size=10.5, color=INK, mono_size=None):
    for text, bold, mono in pieces:
        if not text:
            continue
        chunk, rest = text, ""
        if "\n" in text:
            parts = text.split("\n")
            chunk, rest = parts[0], "\n".join(parts[1:])
        run = par.add_run(chunk)
        cn(run, MONO if mono else CN_BODY,
           (mono_size or size - 0.5) if mono else size,
           bold=bold, color=color, mono=mono)
        if mono:
            # 等宽片段给个浅底，读起来像行内代码
            rpr = run._element.get_or_add_rPr()
            shd = OxmlElement("w:shd")
            shd.set(qn("w:val"), "clear")
            shd.set(qn("w:color"), "auto")
            shd.set(qn("w:fill"), "F1F3F5")
            rpr.append(shd)
        while rest:
            par.add_run().add_break()
            nxt = rest
            more = ""
            if "\n" in rest:
                nxt, more = rest.split("\n", 1)
            r2 = par.add_run(nxt)
            cn(r2, MONO if mono else CN_BODY,
               (mono_size or size - 0.5) if mono else size,
               bold=bold, color=color, mono=mono)
            rest = more


# ---------- 块 ----------
def add_table(doc, tbl):
    thead = tbl.find("thead")
    tbody = tbl.find("tbody")
    rows = []
    if thead is not None:
        rows.append((thead.find("tr"), True))
    if tbody is not None:
        for tr in tbody.findall("tr"):
            rows.append((tr, False))
    if not rows:
        return

    ncol = len(rows[0][0].findall("th")) or len(rows[0][0].findall("td"))
    table = doc.add_table(rows=0, cols=ncol)
    table.style = "Table Grid"
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    cell_margins(table)

    # 固定列宽：A4 正文宽 16.4cm，首列略窄，其余等分
    total = 16.4
    if ncol == 2:
        weights = [0.38, 0.62]
    elif ncol == 3:
        weights = [0.26, 0.36, 0.38]
    else:
        weights = [1.0] * ncol
    widths = [total * w / sum(weights) for w in weights]

    layout = OxmlElement("w:tblLayout")
    layout.set(qn("w:type"), "fixed")
    table._tbl.tblPr.append(layout)
    for i, w in enumerate(widths):
        table.columns[i].width = Cm(w)

    for tr, is_head in rows:
        cells = tr.findall("th") or tr.findall("td")
        r = table.add_row()
        trpr = r._tr.get_or_add_trPr()
        trpr.append(OxmlElement("w:cantSplit"))
        if is_head:
            trpr.append(OxmlElement("w:tblHeader"))
        for i, c in enumerate(cells[:ncol]):
            cell = r.cells[i]
            cell.width = Cm(widths[i])
            cell_borders(cell)
            cell.text = ""
            par = cell.paragraphs[0]
            par.paragraph_format.space_before = Pt(1)
            par.paragraph_format.space_after = Pt(1)
            par.paragraph_format.line_spacing = 1.3
            write_runs(par, inline_runs(c, bold=is_head), size=9, color=INK)
            shade(cell, HEAD_FILL if is_head else "FFFFFF")
    return table


def add_list(doc, ul, size=10.5):
    for li in ul.findall("li"):
        par = doc.add_paragraph()
        pf = par.paragraph_format
        pf.left_indent = Cm(0.75)
        pf.first_line_indent = Cm(-0.35)
        pf.space_before = Pt(1)
        pf.space_after = Pt(1)
        pf.line_spacing = 1.45
        dot = par.add_run("· ")
        cn(dot, CN_BODY, size, color=BLUE_H2)
        write_runs(par, inline_runs(li), size=size)


def build(xml_path, out_docx, img_dir):
    raw = open(xml_path, encoding="utf-8").read()
    root = ET.fromstring("<root>" + raw + "</root>")

    doc = Document()
    sec = doc.sections[0]
    sec.top_margin = Cm(2.2)
    sec.bottom_margin = Cm(2.2)
    sec.left_margin = Cm(2.3)
    sec.right_margin = Cm(2.3)

    normal = doc.styles["Normal"]
    normal.font.name = CN_BODY
    normal.font.size = Pt(10.5)
    normal.element.rPr.rFonts.set(qn("w:eastAsia"), CN_BODY)

    # 页脚页码
    foot = sec.footer.paragraphs[0]
    foot.alignment = WD_ALIGN_PARAGRAPH.CENTER
    page_number(foot)

    first_p = [True]

    for node in root:
        tag = node.tag

        if tag == "title":
            par = doc.add_paragraph()
            par.paragraph_format.space_after = Pt(4)
            run = par.add_run(node.text or "")
            cn(run, CN_HEAD, 21, bold=True, color=INK)
            keep_with_next(par)

            rule = doc.add_paragraph()
            rule.paragraph_format.space_after = Pt(10)
            rr = rule.add_run("")
            cn(rr, CN_BODY, 10)
            pbdr = OxmlElement("w:pBdr")
            bottom = OxmlElement("w:bottom")
            bottom.set(qn("w:val"), "single")
            bottom.set(qn("w:sz"), "8")
            bottom.set(qn("w:color"), "D8E0E6")
            pbdr.append(bottom)
            rule._p.get_or_add_pPr().append(pbdr)

        elif tag == "h1":
            par = doc.add_paragraph(style="Heading 1")
            par.paragraph_format.space_before = Pt(16)
            par.paragraph_format.space_after = Pt(7)
            cn(par.add_run(node.text or ""), CN_HEAD, 15.5, bold=True, color=BLUE_H1)
            keep_with_next(par)

        elif tag == "h2":
            par = doc.add_paragraph(style="Heading 2")
            par.paragraph_format.space_before = Pt(10)
            par.paragraph_format.space_after = Pt(4)
            cn(par.add_run(node.text or ""), CN_HEAD, 12, bold=True, color=BLUE_H2)
            keep_with_next(par)

        elif tag == "p":
            par = doc.add_paragraph()
            pf = par.paragraph_format
            pf.space_after = Pt(7)
            pf.line_spacing = 1.6
            if first_p[0]:
                pf.space_after = Pt(10)
                write_runs(par, inline_runs(node), size=10.5, color="3C4A54")
                first_p[0] = False
            else:
                write_runs(par, inline_runs(node), size=10.5, color=INK)

        elif tag == "table":
            add_table(doc, node)
            gap = doc.add_paragraph()
            gap.paragraph_format.space_after = Pt(2)
            cn(gap.add_run(""), CN_BODY, 6)

        elif tag == "ul":
            add_list(doc, node)

        elif tag == "img":
            path = (node.get("path") or "").replace("@./", "")
            full = os.path.join(img_dir, path) if not os.path.isabs(path) else path
            width_px = float(node.get("width") or 760)
            width_cm = min(width_px / 96 * 2.54, 16.2)
            if os.path.exists(full):
                par = doc.add_paragraph()
                par.alignment = WD_ALIGN_PARAGRAPH.CENTER
                par.paragraph_format.space_before = Pt(8)
                par.paragraph_format.space_after = Pt(2)
                par.add_run().add_picture(full, width=Cm(width_cm))
            else:
                par = doc.add_paragraph()
                cn(par.add_run("[缺图] " + full), CN_BODY, 9, color="B4633C")
            caption = node.get("caption")
            if caption:
                cap = doc.add_paragraph()
                cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
                cap.paragraph_format.space_after = Pt(9)
                cn(cap.add_run(caption), CN_BODY, 9, color=GREY)

    doc.save(out_docx)
    print("saved", out_docx, os.path.getsize(out_docx), "bytes")


if __name__ == "__main__":
    src = sys.argv[1]
    dst = sys.argv[2]
    imgd = sys.argv[3] if len(sys.argv) > 3 else os.path.dirname(src)
    build(src, dst, imgd)

