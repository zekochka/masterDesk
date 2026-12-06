import csv
import hashlib
import json
from pathlib import Path

from docx import Document
from openpyxl import load_workbook

root = Path(__file__).resolve().parents[1]
out = root / 'docs' / 'lz14'
book_path = out / 'MasterDesk_LZ14_WSJF.xlsx'
book = load_workbook(book_path, data_only=False)
sheet = book['WSJF']
with (out / 'dashboard' / 'wsjf.csv').open(encoding='utf-8-sig', newline='') as f:
    rows = list(csv.DictReader(f))
assert len(rows) == 10
scores = []
workbook_by_name = {sheet[f'A{index}'].value: index for index in range(5, 15)}
assert len(workbook_by_name) == 10
for record in rows:
    index = workbook_by_name[record['Инициатива']]
    values = tuple(int(record[k]) for k in ('Ценность', 'Срочность', 'Снижение риска', 'Размер'))
    assert tuple(sheet[f'{col}{index}'].value for col in 'BCDE') == values
    assert sheet[f'F{index}'].value == f'=SUM(B{index}:D{index})'
    assert sheet[f'G{index}'].value == f'=F{index}/E{index}'
    assert sheet[f'H{index}'].value == f'=RANK(G{index},$G$5:$G$14,0)'
    scores.append((sum(values[:3]) / values[3], values))
assert sorted((round(s[0], 2) for s in scores), reverse=True) == [14.5, 9.67, 7, 6.8, 5.8, 5.33, 3.2, 2, 1.38, 0.69]

doc = Document(out / 'MasterDesk_LZ14.docx')
assert len(doc.tables) == 4 and len(doc.inline_shapes) == 4
assert [p.text for p in doc.paragraphs if p.style.name == 'Heading 1'][:6] == [
    '1. WSJF бойынша бастамаларды бағалау',
    '2. Басымдықтарды негіздеу және WIP',
    '3. Басқарушылық дашборд',
    '4. Басшылыққа бір беттік мәртебе есебі',
    '5. Төрт апталық кешігу: спонсормен келіссөз',
    '6. Өзгерістерді басқару және енгізу жоспары',
]
doc_scores = [float(doc.tables[0].cell(i, 6).text) for i in range(1, 11)]
assert doc_scores == sorted((round(score, 2) for score, _ in scores), reverse=True)
assert len(doc.tables[2].rows) == 4 and len(doc.tables[3].rows) == 6
all_text = '\n'.join(p.text for p in doc.paragraphs)
for item in ('40 issue', '11-і жабық', '29-ы ашық', '0 issue', '52 800 ₸', '100 000 ₸', '04.12.2026', 'throughput мәні 4-тен 6', '3 deployment/апта', '16,7%', '60 мин'):
    assert item in all_text, item

metrics = json.loads((out / 'dashboard' / 'metrics.json').read_text(encoding='utf-8'))
assert metrics['issues']['total'] == 40 and metrics['issues']['closed'] == 11
assert [row['Мән'] for row in metrics['flow']] == [6, 2.17, 1.86]
assert [row['Мән'] for row in metrics['dora']] == [3, 14.73, 16.7, 60]
assert metrics['github_flow']['Жабылған issue'] == 0
lz9 = Document(root / 'MasterDesk_LZ9.docx')
lz10 = Document(root / 'MasterDesk_LZ10_DORA_Release_Plan_KZ.docx')
flow_source = [[c.text for c in row.cells] for row in lz9.tables[3].rows][1:]
for source, field in zip(flow_source, ('Throughput', 'Cycle time', 'P85', 'WIP', 'Review time')):
    assert [row[field] for row in metrics['flow_history']] == [float(x.replace(',', '.')) for x in source[1:]]
cfd_source = [[c.text for c in row.cells] for row in lz9.tables[2].rows][1:]
assert len(cfd_source) == len(metrics['cfd_history']) == 14
for source, target in zip(cfd_source, metrics['cfd_history']):
    assert source[0] == target['Күн']
    assert [int(x) for x in source[1:]] == [target[k] for k in ('Backlog', 'In Progress', 'Review', 'Done', 'WIP')]
dora_source = [[c.text for c in row.cells] for row in lz10.tables[3].rows][1:]
assert len(dora_source) == len(metrics['dora_history']) == 4
for source, target in zip(dora_source, metrics['dora_history']):
    assert [int(x) for x in source[1:4]] == [target[k] for k in ('Deployment frequency', 'Ақаулы', 'Сәтті өзгерістер')]
    assert float(source[4].split()[0].replace(',', '.')) == target['Lead time for changes']
    assert round(100 * target['Ақаулы'] / target['Deployment frequency'], 1) == target['Change failure rate']
assert [row['Time to restore service'] for row in metrics['dora_history']] == [None, 45, None, 75]
budget = load_workbook(out / 'references' / 'MasterDesk_LZ8_Budget.xlsx', data_only=True)
assert metrics['budget']['initial_plan'] == budget['Inputs']['B12'].value == 825000
assert metrics['budget']['annual_ops_plan'] == budget['Budget12']['N9'].value == 286400
assert metrics['budget']['initial_actual'] is None and metrics['budget']['annual_ops_actual'] is None
finmodel = load_workbook(out / 'references' / 'finmodel.xlsx', data_only=True)
assert finmodel['TCO']['D18'].value == 915200
assert finmodel['TCO']['C18'].value == 686400

for filename, subdir in (('MasterDesk_LZ14_WSJF.xlsx', ''), ('MasterDesk_LZ9.docx', 'references'), ('MasterDesk_LZ10_DORA_Release_Plan_KZ.docx', 'references')):
    original = hashlib.sha256((root / filename).read_bytes()).hexdigest()
    copied = hashlib.sha256((out / subdir / filename).read_bytes()).hexdigest()
    assert original == copied
screenshots = sorted((out / 'screenshots').glob('*.png'))
assert [file.name for file in screenshots] == ['01_basshylyq.png', '02_komanda_flow.png', '03_komanda_dora.png', '04_wsjf.png']
for file in screenshots:
    assert file.stat().st_size > 20000, file

print('PASS: 10 WSJF rows and formulas match CSV; Word scores, 6 sections, 4 images and scenario/plan preserved')
print('PASS: GitHub snapshot, LZ9 flow/CFD and LZ10 DORA match original reports')
print('PASS: budget and finance values match source models; original reports and Excel unchanged')
