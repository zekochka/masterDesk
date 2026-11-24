import time
from pathlib import Path
from openai import OpenAI

client = OpenAI(
    base_url="http://localhost:1234/v1",
    api_key="lm-studio"
)

models = client.models.list()
model = models.data[0].id

prompt = Path("prompt_v2.txt").read_text(encoding="utf-8")

files = sorted(Path("reports").glob("facts_*.json"))

for file in files:
    print(f"\nГенерация отчёта: {file.name}")

    facts = file.read_text(encoding="utf-8")

    start = time.perf_counter()

    response = client.chat.completions.create(
        model=model,
        messages=[
            {"role": "system", "content": prompt},
            {"role": "user", "content": facts}
        ],
        temperature=0.2,
        max_tokens=8192
    )

    elapsed = time.perf_counter() - start

    report = response.choices[0].message.content

    filename = file.with_name(
        file.stem.replace("facts_", "report_") + ".md"
    )

    filename.write_text(report, encoding="utf-8")

    print(report)
    print(f"\nВремя генерации: {elapsed:.2f} сек.")
    print(f"Сохранено: {filename}")