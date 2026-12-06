from pathlib import Path
from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Inches

root = Path(__file__).resolve().parents[1]
source = root / 'MasterDesk_LZ14.docx'
target = root / 'docs' / 'lz14' / 'MasterDesk_LZ14.docx'
shots = root / 'docs' / 'lz14' / 'screenshots'

doc = Document(source)
updates = {
    14: 'Streamlit дашборды алты панельден тұрады. Басшылыққа вехалар, қаржы, тәуекелдер және тәуелділіктер; командаға ағын мен DORA көрсеткіштері ұсынылады. WSJF жеке бетте беріледі. ЛЗ 9 және ЛЗ 10 оқу модельдері GitHub-тың 01.12.2026 күнгі нақты кесіндісінен бөлек көрсетілген. Төменде төрт жаңа скриншот берілген.',
    15: 'Дашбордты іске қосу: run.cmd. Жергілікті мекенжайы: http://127.0.0.1:8501. metrics.json файлында әр көрсеткіштің кезеңі мен дереккөзі көрсетіледі.',
    18: 'GitHub кесіндісі: 01.12.2026; ЛЗ 9 оқу кезеңі: 19.10–01.11.2026; ЛЗ 10 оқу кезеңі: 12.10–08.11.2026.\nАдресат: TechPoint өкілі Байкенов Оспан.\nМәртебе: САРЫ — қабылдау мен өндірістік іске қосу расталмаған; бюджет фактісі толық емес. Бұл 4 апталық кешігу сценарийінен бөлек нақты есеп.',
    19: 'Орындалған: ЛЗ 11 бойынша 10.11.2026 күні жинақтау, lint, 4 unit-тест, PostgreSQL-пен API тексеруі және өтінімді құру/аяқтау қолмен тексерілді. 01.12.2026 күні GitHub API қайта тексерілді: 40 issue-дың 11-і жабық (27,5%), 29-ы ашық. 02.11–24.11.2026 аралығында 0 issue жабылған. Issue үлесі өнімнің дайындық пайызы емес.',
    20: 'Ағымдағы жұмыс: ашық 29 issue-ды басымдығына қарай тексеру, негізгі сценарийді қабылдауға дайындау, резервтік көшіру мен қолжетімділік құқықтарын растау.',
    39: 'Дереккөздер: MasterDesk_LZ9.docx; MasterDesk_LZ10_DORA_Release_Plan_KZ.docx; docs/finmodel.xlsx; docs/lz8/MasterDesk_LZ8_Budget.xlsx; ЛЗ 11 және ЛЗ 13 есептері; pm-assistant/github_data.py арқылы 01.12.2026 күнгі GitHub API. Репозиторий: https://github.com/zekochka/masterDesk.',
}
for index, value in updates.items():
    paragraph = doc.paragraphs[index]
    paragraph.runs[0].text = value
    for run in paragraph.runs[1:]:
        run.text = ''

doc.tables[1].cell(2, 1).paragraphs[0].runs[0].text = (
    'ЛЗ 9 оқу симуляциясы: Sprint 1 → 2, throughput 4 → 6 тапсырма, '
    'орташа cycle time 3,75 → 2,17 күн, WIP 2,29 → 1,86; күнделікті CFD бар.'
)
doc.tables[1].cell(3, 1).paragraphs[0].runs[0].text = (
    'ЛЗ 10 оқу моделі, 12.10–08.11.2026: 3 deployment/апта, '
    'lead time 14 сағ 44 мин, CFR 16,7%, қалпына келу 60 мин. Нақты production өлшемі емес.'
)

anchor = doc.paragraphs[16]
figures = [
    ('1-сурет. Басшылық панельдері: вехалар, бюджет, тәуекелдер және тәуелділіктер.', '01_basshylyq.png'),
    ('2-сурет. ЛЗ 9 ағын динамикасы және күнделікті CFD (оқу деректері).', '02_komanda_flow.png'),
    ('3-сурет. ЛЗ 10 төрт DORA метрикасының апталық динамикасы (оқу моделі).', '03_komanda_dora.png'),
    ('4-сурет. WSJF басымдықтары және 10 бастаманың кестесі.', '04_wsjf.png'),
]
for index, (caption, filename) in enumerate(figures):
    if index == 3:
        summary = anchor.insert_paragraph_before(style='Normal')
        summary.add_run('Тарихи оқу нәтижелері. ').bold = True
        summary.add_run('ЛЗ 9-да екінші спринттің throughput мәні 4-тен 6 тапсырмаға өсті; орташа cycle time 3,75-тен 2,17 күнге, орташа WIP 2,29-дан 1,86-ға түсті. CFD-де 22.10 күні Review бағанында 3 тапсырма болған. ЛЗ 10-да апталық deployment саны 2, 3, 3, 4; сәтті өзгерістердің апталық lead time мәні 18,0-ден 13,2 сағатқа қысқарған. Жалпы төрт DORA метрикасы: 12/4 = 3 deployment/апта; 221/15 = 14,73 сағ; 2/12 = 16,7%; (45+75)/2 = 60 мин. Бұл көрсеткіштер нақты production нәтижелері емес, оқу үшін құрастырылған деректер.')
        current = anchor.insert_paragraph_before(style='Normal')
        current.add_run('Ағымдағы дерекпен шекара. ').bold = True
        current.add_run('GitHub-та 01.12.2026 күні 40 issue-дың 11-і жабық; 02.11–24.11 аралығында 0 issue жабылған. Бұл басқа кезең және басқа өлшем: оны оқу спринттерінің throughput немесе DORA нәтижесімен біріктіруге болмайды. Нақты production DORA мен Projects cycle time/WIP әлі өлшенбеген.')
    p = anchor.insert_paragraph_before(style='Normal')
    p.paragraph_format.page_break_before = True
    p.paragraph_format.keep_with_next = True
    p.add_run(caption).bold = True
    picture = anchor.insert_paragraph_before(style='Normal')
    picture.alignment = WD_ALIGN_PARAGRAPH.CENTER
    picture.paragraph_format.keep_together = True
    picture.add_run().add_picture(str(shots / filename), width=Inches(5.7))

doc.save(target)
print(target)
