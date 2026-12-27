"""هستهٔ محاسباتی پایتونی سایت.

همهٔ توابع دقیق (بدون خطای اعشاری) با Fraction و عدد صحیح کار می‌کنند.
از این ماژول هم برای API سمت سرور استفاده می‌شود و هم برای
مقایسهٔ نتیجهٔ ابزارهای جاوااسکریپت در تست‌های خودکار.
"""
from __future__ import annotations

from fractions import Fraction
from math import gcd, isqrt
from statistics import median

MAX_FACTOR = 10**12  # سقف عدد برای تجزیه (با تقسیم آزمایشی سریع است)


class MathInputError(ValueError):
    """خطای ورودی کاربر؛ پیام آن فارسی و قابل نمایش است."""


def _need_int(x, name="عدد", lo=None, hi=None) -> int:
    try:
        v = int(x)
    except (TypeError, ValueError):
        raise MathInputError(f"{name} باید عدد صحیح باشد.")
    if lo is not None and v < lo:
        raise MathInputError(f"{name} باید حداقل {lo} باشد.")
    if hi is not None and v > hi:
        raise MathInputError(f"{name} باید حداکثر {hi} باشد.")
    return v


# ---------- ب.م.م و ک.م.م ----------
def gcd_many(nums):
    g = 0
    for n in nums:
        g = gcd(g, n)
    return g


def lcm_two(a, b):
    return a // gcd(a, b) * b


def lcm_many(nums):
    out = 1
    for n in nums:
        out = lcm_two(out, n)
    return out


def euclid_steps(a, b):
    """مراحل الگوریتم اقلیدس: لیست (a, b, q, r)."""
    steps = []
    while b:
        q, r = divmod(a, b)
        steps.append((a, b, q, r))
        a, b = b, r
    return steps


# ---------- اعداد اول و تجزیه ----------
def factorize(n: int) -> dict[int, int]:
    n = _need_int(n, "عدد", 2, MAX_FACTOR)
    f: dict[int, int] = {}
    p = 2
    while p * p <= n:
        while n % p == 0:
            f[p] = f.get(p, 0) + 1
            n //= p
        p += 1 if p == 2 else 2
    if n > 1:
        f[n] = f.get(n, 0) + 1
    return f


def divisors(n: int) -> list[int]:
    n = _need_int(n, "عدد", 1, MAX_FACTOR)
    small, large = [], []
    i = 1
    while i * i <= n:
        if n % i == 0:
            small.append(i)
            if i != n // i:
                large.append(n // i)
        i += 1
    return small + large[::-1]


def sieve(n: int) -> list[int]:
    n = _need_int(n, "عدد", 2, 10**6)
    flags = bytearray([1]) * (n + 1)
    flags[0:2] = b"\x00\x00"
    for i in range(2, isqrt(n) + 1):
        if flags[i]:
            flags[i * i :: i] = bytearray(len(flags[i * i :: i]))
    return [i for i, v in enumerate(flags) if v]


# ---------- مثلث خیام ----------
def pascal(rows: int) -> list[list[int]]:
    rows = _need_int(rows, "تعداد سطر", 1, 60)
    tri = [[1]]
    for _ in range(rows - 1):
        prev = tri[-1]
        tri.append([1] + [prev[i] + prev[i + 1] for i in range(len(prev) - 1)] + [1])
    return tri


# ---------- کسر ----------
def parse_fraction(s) -> Fraction:
    try:
        return Fraction(str(s).strip())
    except (ValueError, ZeroDivisionError):
        raise MathInputError("کسر یا عدد واردشده معتبر نیست.")


def frac_op(a, b, op):
    a, b = parse_fraction(a), parse_fraction(b)
    if op == "+":
        r = a + b
    elif op == "-":
        r = a - b
    elif op == "*":
        r = a * b
    elif op == "/":
        if b == 0:
            raise MathInputError("تقسیم بر صفر ممکن نیست.")
        r = a / b
    else:
        raise MathInputError("عملگر نامعتبر است.")
    return r


# ---------- معادله و دستگاه ----------
def solve_linear(a, b, c, d):
    """a x + b = c x + d  →  (نوع، جواب)"""
    a, b, c, d = (parse_fraction(v) for v in (a, b, c, d))
    k, m = a - c, d - b
    if k == 0:
        return ("infinite", None) if m == 0 else ("none", None)
    return "one", m / k


def solve_system(a1, b1, c1, a2, b2, c2):
    a1, b1, c1, a2, b2, c2 = (parse_fraction(v) for v in (a1, b1, c1, a2, b2, c2))
    det = a1 * b2 - a2 * b1
    if det == 0:
        same = a1 * c2 == a2 * c1 and b1 * c2 == b2 * c1
        return ("infinite", None) if same and (a1, b1, a2, b2) != (0, 0, 0, 0) else ("none", None)
    return "one", ((c1 * b2 - c2 * b1) / det, (a1 * c2 - a2 * c1) / det)


# ---------- آمار ----------
def describe(data):
    xs = sorted(Fraction(str(x)) for x in data)
    if not xs:
        raise MathInputError("دادهای وارد نشده است.")
    counts: dict[Fraction, int] = {}
    for x in xs:
        counts[x] = counts.get(x, 0) + 1
    top = max(counts.values())
    modes = [] if top == 1 else sorted(k for k, v in counts.items() if v == top)
    n = len(xs)
    lower = xs[: n // 2]
    upper = xs[(n + 1) // 2 :]
    return {
        "n": n,
        "sum": sum(xs),
        "mean": sum(xs) / n,
        "median": Fraction(median(xs)),
        "modes": modes,
        "min": xs[0],
        "max": xs[-1],
        "range": xs[-1] - xs[0],
        "q1": Fraction(median(lower)) if lower else xs[0],
        "q3": Fraction(median(upper)) if upper else xs[-1],
    }


def fraction_to_json(x):
    if isinstance(x, Fraction):
        return str(x)
    if isinstance(x, (list, tuple)):
        return [fraction_to_json(i) for i in x]
    if isinstance(x, dict):
        return {str(k): fraction_to_json(v) for k, v in x.items()}
    return x
