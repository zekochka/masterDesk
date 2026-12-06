import numpy as np
import matplotlib.pyplot as plt
from datetime import datetime, timedelta

# ==========================================
# 1. БАСТАПҚЫ ПАРАМЕТРЛЕР ЖӘНЕ ТАРИХИ ДЕРЕКТЕР
# ==========================================
# 100% қайталануы үшін кездейсоқ сандар генераторының дәні (seed)
rng = np.random.default_rng(42)

# Тарихи апталық өткізу қабілеті (Throughput: аптасына жабылған User Story саны)
# Әдістеме талабы: 0 болған апталар (сессия, мерекелер, сырқат) міндетті түрде сақталған
history = np.array([2, 0, 3, 1, 2, 0, 2, 3, 1, 2, 1, 2])

# Бэклогтағы қалған User Story саны (MasterDesk: 16 MVP + 4 кейінгі = 20)
BACKLOG_N = 20

# Монте-Карло прогондарының саны (симуляция көлемі)
RUNS = 10_000

# ==========================================
# 2. МОНТЕ-КАРЛО СИМУЛЯЦИЯСЫН ОРЫНДАУ
# ==========================================
weeks = np.empty(RUNS, dtype=int)

for i in range(RUNS):
    done, w = 0, 0
    while done < BACKLOG_N:
        # Тарихи үлестірімнен кездейсоқ аптаны таңдау
        done += rng.choice(history)
        w += 1
    weeks[i] = w

# Перцентильдерді (сенімділік деңгейлерін) есептеу
p50 = int(np.percentile(weeks, 50))
p70 = int(np.percentile(weeks, 70))
p85 = int(np.percentile(weeks, 85))
p95 = int(np.percentile(weeks, 95))

# Бүгінгі күннен бастап календарлық күндерге аудару (20.10.2026 бастап)
base_date = datetime(2026, 10, 20)
d_p50 = base_date + timedelta(weeks=p50)
d_p70 = base_date + timedelta(weeks=p70)
d_p85 = base_date + timedelta(weeks=p85)
d_p95 = base_date + timedelta(weeks=p95)

# ==========================================
# 3. НӘТИЖЕЛЕРДІ КОНСОЛЬҒА ШЫҒАРУ
# ==========================================
print("=== MasterDesk: Монте-Карло симуляциясының қорытындысы (10 000 прогон) ===")
print(f"Тарихи throughput: орташа мәні = {history.mean():.2f} story/апта, медиана = {np.median(history):.1f}")
print(f"P50 (50% ықтималдық - орташа):      {p50} апта -> {d_p50.strftime('%d.%m.%Y')}")
print(f"P70 (70% ықтималдық - жұмыс жоспары): {p70} апта -> {d_p70.strftime('%d.%m.%Y')}")
print(f"P85 (85% ықтималдық - міндеттеме):    {p85} апта -> {d_p85.strftime('%d.%m.%Y')}")
print(f"P95 (95% ықтималдық - консервативті):  {p95} апта -> {d_p95.strftime('%d.%m.%Y')}")

# ==========================================
# 4. ГРАФИКТЕРДІ ҚҰРУ ЖӘНЕ КӨРСЕТУ
# ==========================================
plt.figure(figsize=(13, 5))

# 1-график: Гистограмма (Тапсырмалардың аяқталу ықтималдығының үлестірімі)
plt.subplot(1, 2, 1)
bins_range = np.arange(weeks.min() - 0.5, weeks.max() + 1.5, 1)
plt.hist(weeks, bins=bins_range, density=True, color='#3182ce', edgecolor='black', alpha=0.7)
plt.axvline(p50, color='orange', linestyle='--', linewidth=2, label=f'P50: {p50} апта')
plt.axvline(p85, color='red', linestyle='-', linewidth=2, label=f'P85: {p85} апта')
plt.axvline(p95, color='darkred', linestyle=':', linewidth=2, label=f'P95: {p95} апта')

plt.title('Тапсырмаларды аяқтау мерзімінің үлестірімі', fontsize=11, fontweight='bold')
plt.xlabel('Қажетті апта саны', fontsize=10)
plt.ylabel('Ықтималдық тығыздығы', fontsize=10)
plt.legend()
plt.grid(True, linestyle=':', alpha=0.6)

# 2-график: Кумулятивті қисық (CDF - Сәйкестік деңгейін таңдау қисығы)
plt.subplot(1, 2, 2)
sorted_weeks = np.sort(weeks)
cumulative_probs = np.arange(1, len(sorted_weeks) + 1) / len(sorted_weeks) * 100

plt.plot(sorted_weeks, cumulative_probs, color='#38a169', linewidth=2.5, label='CDF қисығы')
plt.axhline(50, color='orange', linestyle='--', alpha=0.7)
plt.axhline(85, color='red', linestyle='--', alpha=0.7)
plt.axhline(95, color='darkred', linestyle='--', alpha=0.7)

plt.axvline(p50, color='orange', linestyle='--', label=f'P50 = {p50} апта (50%)')
plt.axvline(p85, color='red', linestyle='--', label=f'P85 = {p85} апта (85%)')
plt.axvline(p95, color='darkred', linestyle='--', label=f'P95 = {p95} апта (95%)')

plt.title('Кумулятивті сенімділік қисығы (CDF)', fontsize=11, fontweight='bold')
plt.xlabel('Аяқталу мерзімі (апта)', fontsize=10)
plt.ylabel('Сенімділік деңгейі (%)', fontsize=10)
plt.legend(loc='lower right')
plt.grid(True, linestyle=':', alpha=0.6)

plt.tight_layout()
plt.show()