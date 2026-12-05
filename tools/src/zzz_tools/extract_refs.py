"""Extract text and tables from the reference documents into Markdown.

    uv run zzz-refs              # reads reference/, writes reference/extracted

Copy (nutrition numbers, FAQ answers, the owners' wording) should come from these
files, never from memory.
"""

from __future__ import annotations

import argparse
from pathlib import Path

from docx import Document
from docx.table import Table
from docx.text.paragraph import Paragraph
from pypdf import PdfReader

from . import REPO_ROOT


def _table_to_markdown(table: Table) -> str:
    rows: list[list[str]] = []
    for row in table.rows:
        seen: set[int] = set()
        cells: list[str] = []
        for cell in row.cells:  # a merged cell is returned once per column it spans
            if id(cell._tc) not in seen:
                seen.add(id(cell._tc))
                cells.append(" ".join(cell.text.split()))
        rows.append(cells)
    if not rows:
        return ""
    width = max(len(r) for r in rows)
    rows = [r + [""] * (width - len(r)) for r in rows]
    lines = ["| " + " | ".join(rows[0]) + " |", "|" + " --- |" * width]
    lines += ["| " + " | ".join(r) + " |" for r in rows[1:]]
    return "\n".join(lines)


def docx_to_markdown(path: Path) -> str:
    """Paragraphs and tables in document order (python-docx lists them separately)."""
    doc = Document(str(path))
    parts: list[str] = []
    for child in doc.element.body.iterchildren():
        tag = child.tag.rsplit("}", 1)[-1]
        if tag == "p":
            para = Paragraph(child, doc)
            text = para.text.strip()
            if not text:
                continue
            style = (para.style.name if para.style is not None else "") or ""
            if style.startswith("Heading"):
                level = style.removeprefix("Heading").strip()
                parts.append(f"{'#' * (int(level) if level.isdigit() else 2)} {text}")
            elif style.startswith("List"):
                parts.append(f"- {text}")
            else:
                parts.append(text)
        elif tag == "tbl":
            md = _table_to_markdown(Table(child, doc))
            if md:
                parts.append(md)
    return "\n\n".join(parts) + "\n"


def pdf_to_text(path: Path) -> str:
    reader = PdfReader(str(path))
    return "\n\n".join((page.extract_text() or "").strip() for page in reader.pages) + "\n"


def run(src: Path, out: Path) -> list[Path]:
    out.mkdir(parents=True, exist_ok=True)
    written: list[Path] = []
    for path in sorted(src.iterdir()):
        suffix = path.suffix.lower()
        if suffix == ".docx":
            body = docx_to_markdown(path)
        elif suffix == ".pdf":
            body = pdf_to_text(path)
        else:
            continue
        stem = "-".join(
            path.stem.lower().replace("_", " ").replace("(", " ").replace(")", " ").split()
        )
        target = out / f"{stem}.md"
        target.write_text(f"<!-- extracted from {path.name} -->\n\n{body}")
        print(f"wrote  {target.relative_to(REPO_ROOT)}")
        written.append(target)
    return written


def main() -> None:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawTextHelpFormatter
    )
    parser.add_argument("--src", type=Path, default=REPO_ROOT / "reference")
    parser.add_argument("--out", type=Path, default=REPO_ROOT / "reference" / "extracted")
    args = parser.parse_args()
    run(args.src, args.out)


if __name__ == "__main__":
    main()
