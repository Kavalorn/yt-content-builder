"""Як міряти класифікатор «підходить / ні» — однаково для всіх варіантів.

Мірило одне на всіх, інакше порівняння між варіантами нічого не варте:
поріг рішення підбирається лише на навчальній частині (перехресною
перевіркою за групами), а перевірка — на найсвіжішій частині, якої модель
не бачила.
"""

from __future__ import annotations

from collections.abc import Callable

import numpy as np
import pandas as pd
from scipy.stats import spearmanr
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics import average_precision_score, f1_score, precision_score, recall_score
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.model_selection import GroupKFold


# ── дублі й поділ ──────────────────────────────────────────────────────────


def duplicate_groups(titles: list[str], urls: list[str], threshold: float = 0.6) -> np.ndarray:
    """
    Та сама новина з кількох джерел — одна група: «DeepSeek-v4.1-Flash-1017» і
    «DeepSeek: DeepSeek v4.1 Flash 1017». Схожість — за буквосполученнями
    назви, бо слова в таких назвах ріжуться по-різному. Однакове посилання —
    теж одна група.
    """
    n = len(titles)
    parent = list(range(n))

    def find(i: int) -> int:
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    def union(a: int, b: int) -> None:
        ra, rb = find(a), find(b)
        if ra != rb:
            parent[rb] = ra

    grams = TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), lowercase=True).fit_transform(titles)
    sims = cosine_similarity(grams)
    for i, j in zip(*np.where(np.triu(sims, k=1) >= threshold)):
        union(int(i), int(j))
    seen: dict[str, int] = {}
    for i, url in enumerate(urls):
        key = (url or "").split("#")[0].rstrip("/").lower()
        if key in seen:
            union(seen[key], i)
        elif key:
            seen[key] = i
    return np.array([find(i) for i in range(n)])


def time_split(df: pd.DataFrame, test_share: float) -> tuple[pd.DataFrame, pd.DataFrame]:
    """Давніші групи — навчання, найсвіжіші — перевірка. Група не ріжеться."""
    start = df.groupby("group").first_seen.min().sort_values()
    sizes = df.groupby("group").size().reindex(start.index)
    cut = sizes.cumsum() > len(df) * (1 - test_share)
    test_groups = set(start.index[cut.values])
    test = df[df.group.isin(test_groups)].copy()
    train = df[~df.group.isin(test_groups)].copy()
    return train, test


# ── оцінка варіанта ────────────────────────────────────────────────────────


def best_threshold(y: np.ndarray, p: np.ndarray) -> float:
    """Поріг, за якого F1 найвищий, — на навчальних передбаченнях."""
    candidates = np.unique(np.round(p, 4))
    if len(candidates) > 200:
        candidates = np.quantile(p, np.linspace(0.01, 0.99, 199))
    best, best_f1 = 0.5, -1.0
    for t in candidates:
        f1 = f1_score(y, p >= t, zero_division=0)
        if f1 > best_f1:
            best, best_f1 = float(t), f1
    return best


def cv_proba(
    make: Callable[[], object],
    X: np.ndarray,
    y: np.ndarray,
    groups: np.ndarray,
    weight: np.ndarray | None = None,
    folds: int = 5,
) -> np.ndarray:
    """Передбачення для навчальної частини — кожне від моделі, що цього рядка не бачила."""
    p = np.zeros(len(y))
    for fit_idx, val_idx in GroupKFold(n_splits=folds).split(X, y, groups):
        model = make()
        fit(model, X[fit_idx], y[fit_idx], None if weight is None else weight[fit_idx])
        p[val_idx] = model.predict_proba(X[val_idx])[:, 1]
    return p


def fit(model: object, X: np.ndarray, y: np.ndarray, weight: np.ndarray | None) -> None:
    """Вага рядка — останньому кроку конвеєра або самій моделі."""
    if weight is None:
        model.fit(X, y)
        return
    steps = getattr(model, "steps", None)
    if steps:
        model.fit(X, y, **{f"{steps[-1][0]}__sample_weight": weight})
    else:
        model.fit(X, y, sample_weight=weight)


def pick(
    makers: dict[str, Callable[[], object]],
    X: np.ndarray,
    y: np.ndarray,
    groups: np.ndarray,
    weight: np.ndarray | None = None,
) -> tuple[str, np.ndarray]:
    """Найкращий із кількох (наприклад, сила регуляризації) — за середньою точністю на перехресній перевірці."""
    best_key, best_p, best_score = "", np.zeros(len(y)), -1.0
    for key, make in makers.items():
        p = cv_proba(make, X, y, groups, weight)
        score = average_precision_score(y, p)
        if score > best_score:
            best_key, best_p, best_score = key, p, score
    return best_key, best_p


def top_of_day(test: pd.DataFrame, p: np.ndarray, k: int = 5, min_items: int = 8) -> float:
    """Частка справді «так» серед перших k за добу — у добах, де статей досить."""
    days = pd.to_datetime(test.first_seen, unit="ms").dt.date.values
    shares = []
    for day in np.unique(days):
        mask = days == day
        if mask.sum() < min_items:
            continue
        order = np.argsort(-p[mask])[:k]
        shares.append(test.y.values[mask][order].mean())
    return float(np.mean(shares)) if shares else float("nan")


def row(name: str, test: pd.DataFrame, p: np.ndarray, threshold: float, ms: float | None = None) -> dict:
    """Рядок підсумкової таблиці — людськими словами."""
    y = test.y.values
    picked = p >= threshold
    fit = test.fit.values.astype(float)
    known = ~np.isnan(fit)
    return {
        "варіант": name,
        "чистота": precision_score(y, picked, zero_division=0) if picked.any() else float("nan"),
        "повнота": recall_score(y, picked, zero_division=0),
        "F1": f1_score(y, picked, zero_division=0),
        "PR-AUC": average_precision_score(y, p) if len(np.unique(p)) > 1 else float(y.mean()),
        "верх дня (5)": top_of_day(test, p),
        "Спірмен з 0–10": spearmanr(p[known], fit[known]).statistic if len(np.unique(p[known])) > 1 else float("nan"),
        "позначено «так»": int(picked.sum()),
        "мс/назва": ms,
    }


# ── схожість на канал ──────────────────────────────────────────────────────


def similarity_features(
    vectors: np.ndarray,
    times: np.ndarray,
    refs: dict[str, tuple[np.ndarray, np.ndarray | None]],
) -> pd.DataFrame:
    """
    Схожість кожної статті на еталонні набори: найближчий і середнє трьох
    найближчих. Еталон із часом (`ref_times`) береться лише той, що вже був
    на момент статті: відео, зняте за цією самою статтею, інакше підказувало
    б відповідь із майбутнього.
    """
    out: dict[str, np.ndarray] = {}
    for name, (ref, ref_times) in refs.items():
        if len(ref) == 0:
            continue
        sims = vectors @ ref.T
        if ref_times is not None:
            sims = np.where(ref_times[None, :] < times[:, None], sims, -1.0)
        k = min(3, sims.shape[1])
        out[f"{name}_max"] = sims.max(axis=1)
        out[f"{name}_top3"] = np.sort(sims, axis=1)[:, -k:].mean(axis=1)
    return pd.DataFrame(out)


# ── суворіше мірило (експеримент 02) ───────────────────────────────────────


def rolling_windows(df: pd.DataFrame, chunks: int = 6, tests: int = 3) -> list[tuple[np.ndarray, np.ndarray]]:
    """
    Кілька перевірок поспіль за часом: стрічка ріжеться на `chunks` шматків, і
    для кожного з останніх `tests` модель вчиться на всьому давнішому, а
    перевіряється на ньому. Одна перевірка на 30 «так» тоне в шумі; три —
    уже щось кажуть. Група дублів не ріжеться.
    """
    start = df.groupby("group").first_seen.min().sort_values()
    sizes = df.groupby("group").size().reindex(start.index)
    share = (sizes.cumsum() / len(df)).values
    chunk_of = dict(zip(start.index, np.minimum((share - 1e-9) * chunks, chunks - 1).astype(int)))
    chunk = df.group.map(chunk_of).values
    return [(np.where(chunk < i)[0], np.where(chunk == i)[0]) for i in range(chunks - tests, chunks)]


def precision_at_recall(y: np.ndarray, p: np.ndarray, recall: float = 0.5) -> float:
    """Чистота, коли знайдено задану частку справді «так», — без порогу, однаково для всіх варіантів."""
    if y.sum() == 0:
        return float("nan")
    order = np.argsort(-p, kind="stable")
    hits = np.cumsum(y[order])
    k = int(np.searchsorted(hits, recall * y.sum()))
    return float(hits[k] / (k + 1))


def bootstrap_ci(y: np.ndarray, p: np.ndarray, metric: Callable[[np.ndarray, np.ndarray], float], n: int = 1000, seed: int = 0) -> tuple[float, float]:
    """95% інтервал метрики — переставлянням перевірних рядків."""
    rng = np.random.default_rng(seed)
    values = []
    for _ in range(n):
        idx = rng.integers(0, len(y), len(y))
        if y[idx].min() == y[idx].max():
            continue
        values.append(metric(y[idx], p[idx]))
    return float(np.percentile(values, 2.5)), float(np.percentile(values, 97.5))
