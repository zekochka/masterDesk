import re
import zipfile
from pathlib import Path

root = Path(__file__).resolve().parents[1] / 'docs' / 'lz14'
archive = root / 'MasterDesk_LZ14_FINAL.zip'
files = [root / name for name in (
    'README.md', 'VALIDATION.md', 'GPT_EXPLAINER.md', 'run.cmd',
    'MasterDesk_LZ14.docx', 'MasterDesk_LZ14_WSJF.xlsx',
    'dashboard/dashboard.py', 'dashboard/metrics.json',
    'dashboard/requirements.txt', 'dashboard/wsjf.csv',
    'references/finmodel.xlsx', 'references/MasterDesk_LZ8_Budget.xlsx',
    'references/MasterDesk_LZ9.docx', 'references/MasterDesk_LZ10_DORA_Release_Plan_KZ.docx',
    'screenshots/01_basshylyq.png', 'screenshots/02_komanda_flow.png',
    'screenshots/03_komanda_dora.png', 'screenshots/04_wsjf.png',
)]
patterns = [
    re.compile(rb'GITHUB_TOKEN\s*='),
    re.compile(rb'github_pat_[A-Za-z0-9_]{20,}'),
    re.compile(rb'gh[pousr]_[A-Za-z0-9_]{20,}'),
    re.compile(rb'Bearer\s+[A-Za-z0-9_.-]{20,}'),
]
for file in files:
    assert file.is_file(), file
    payloads = [file.read_bytes()]
    if file.suffix.lower() in ('.docx', '.xlsx'):
        with zipfile.ZipFile(file) as office:
            payloads.extend(office.read(name) for name in office.namelist()
                            if name.endswith(('.xml', '.rels')))
    for payload in payloads:
        assert not any(pattern.search(payload) for pattern in patterns), file

with zipfile.ZipFile(archive, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zipped:
    for file in files:
        zipped.write(file, file.relative_to(root).as_posix())
with zipfile.ZipFile(archive) as zipped:
    assert zipped.testzip() is None
    assert len(zipped.namelist()) == len(files)
    assert not any('.env' in name or '.venv' in name or 'token' in name.lower()
                   for name in zipped.namelist())
print('Archive:', archive)
print('Files:', len(files), 'Bytes:', archive.stat().st_size)
print('Secret patterns: none')
