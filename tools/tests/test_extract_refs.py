from docx import Document

from zzz_tools.extract_refs import docx_to_markdown


def test_docx_tables_and_paragraphs_keep_document_order(tmp_path):
    doc = Document()
    doc.add_paragraph("Intro line")
    table = doc.add_table(rows=2, cols=2)
    table.rows[0].cells[0].text = "Per"
    table.rows[0].cells[1].text = "100 ml"
    table.rows[1].cells[0].text = "Energy (kcal)"
    table.rows[1].cells[1].text = "15.6"
    doc.add_paragraph("Footnote")
    path = tmp_path / "t.docx"
    doc.save(path)

    md = docx_to_markdown(path)

    assert md.index("Intro line") < md.index("| Per | 100 ml |") < md.index("Footnote")
    assert "| Energy (kcal) | 15.6 |" in md
