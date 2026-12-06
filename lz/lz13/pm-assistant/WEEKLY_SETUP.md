# MasterDesk — ЛЗ-13, автоматический отчёт

Распаковать ZIP в корень masterDesk. Существующие main.py, github_data.py, collect_context.py, ai_report_v3.py, промпты и отчёты не заменяются.

Требования: приватный репозиторий, доверенные участники и защищённая main; Windows runner с дополнительной меткой pm-assistant и статусом Idle; Python в PATH; LM Studio на 127.0.0.1:1234, Qwen загружена, Thinking выключен, контекст 32768 (при необходимости больше или уменьшить входные данные). В репозитории должны присутствовать уже созданные lz/lz13/pm-assistant/prompt_v3.txt и lz/lz13/pm-assistant/project_context.txt. Не коммитить секреты, .env и .venv. Не подключать личный runner к публичному репозиторию. Не направлять на runner недоверенные PR или workflow.

После commit/push и merge в main: Actions → MasterDesk AI Weekly Report → Run workflow → main. Отчёт появится в Artifacts (после успешного выполнения). Расписание: пятница, 10:00 UTC / 15:00 Астана. Последние семь завершённых дней по UTC. Ноутбук, Runner и LM Studio должны работать. Выключенный runner не может выполнить работу в срок.

Токен для workflow встроенный GITHUB_TOKEN, только чтение. JSON не загружается в Artifacts; временные данные удаляются. Отчёт является черновиком: проверка PM обязательна. Не публиковать чувствительную информацию в Issues/PR, доступных ассистенту. Никакие данные внешним LLM не отправляются; сам отчёт сохраняется в GitHub Artifacts.

Необязательный локальный тест (из корня):

```powershell
cd lz/lz13/pm-assistant
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements-weekly.txt
python weekly_status.py
```

Локальный запуск использует существующий .env и сохраняет файлы во временной папке; путь выводится в консоль. Для конкретного завершённого периода можно передать `--start YYYY-MM-DD --end YYYY-MM-DD`.
