import time
from pathlib import Path
from openai import OpenAI

client = OpenAI(
    base_url="http://localhost:1234/v1",
    api_key="lm-studio"
)

model = client.models.list().data[0].id

prompt = Path("prompt_v3.txt").read_text(
    encoding="utf-8"
)

project_context = Path("project_context.txt").read_text(
    encoding="utf-8"
)

files = sorted(Path("reports").glob("context_*.json"))

for file in files:
    print(f"\nАнализ: {file.name}")

    facts = file.read_text(encoding="utf-8")

    user_content = (
        f"ЖОБА ТУРАЛЫ АҚПАРАТ:\n{project_context}\n\n"
        f"GITHUB ДЕРЕКТЕРІ:\n{facts}"
    )

    start = time.perf_counter()

    try:
        response = client.chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": prompt},
                {"role": "user", "content": user_content}
            ],
            temperature=0.2,
            max_tokens=4096
        )
    except Exception as e:
        print("Ошибка:", e)
        print("Подробности:", getattr(e, "body", None))
        continue

    elapsed = time.perf_counter() - start

    choice = response.choices[0]
    report = choice.message.content

    print(f"Время генерации: {elapsed:.2f} сек.")
    print("Finish reason:", choice.finish_reason)
    print("Tokens:", response.usage)

    if not report or not report.strip():
        print("Ошибка: пустой ответ")
        continue

    if choice.finish_reason == "length":
        print("Внимание: отчёт мог быть обрезан")

    filename = file.with_name(
        file.stem.replace("context_", "report_") + "_v3.md"
    )

    filename.write_text(report, encoding="utf-8")

    print(report)
    print(f"\nСохранено: {filename}")