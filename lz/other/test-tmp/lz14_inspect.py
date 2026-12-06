from pathlib import Path
from docx import Document
from openpyxl import load_workbook

root = Path(__file__).resolve().parents[1]
doc = Document(root / 'MasterDesk_LZ14.docx')
print('DOCX paragraphs:', len(doc.paragraphs), 'tables:', len(doc.tables), 'images:', len(doc.inline_shapes))
for i, p in enumerate(doc.paragraphs):
    text = p.text.strip()
    if text:
        print(f'P{i} [{p.style.name}]: {text[:300]}')
for ti, table in enumerate(doc.tables):
    print('TABLE', ti, 'rows', len(table.rows), 'cols', len(table.columns))
    for ri, row in enumerate(table.rows):
        print(' ', ri, ' | '.join(c.text.replace('\n', '; ')[:150] for c in row.cells))

book = load_workbook(root / 'MasterDesk_LZ14_WSJF.xlsx', data_only=False)
print('WORKBOOK sheets:', book.sheetnames)
for sheet in book:
    print('SHEET', sheet.title, sheet.max_row, sheet.max_column)
    for row in sheet.iter_rows():
        populated = [f'{c.coordinate}={str(c.value)[:120]}' for c in row if c.value is not None]
        if populated:
            print(' ', ' | '.join(populated))
