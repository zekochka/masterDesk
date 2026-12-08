"""MasterDesk ЛЗ 6 Word кірістері. Тәуелділік: numpy."""
import numpy as np

history = np.array([5, 7, 4, 0, 6, 8, 5])
rng = np.random.default_rng(42)
weeks = np.zeros(10_000, dtype=int)
for idx in range(len(weeks)):
    completed = 0
    while completed < 30:
        completed += rng.choice(history)
        weeks[idx] += 1

print(f"Орташа апта: {weeks.mean():.4f}")
for p in (50, 70, 85, 95):
    week = int(np.percentile(weeks, p, method="higher"))
    print(f"P{p}: {week} апта; F({week})={(weeks <= week).mean():.2%}")
