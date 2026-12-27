"""ریاضیک — بک‌اند Flask.

اجرا:  python app.py   (یا)   flask --app app run
"""
from __future__ import annotations

import functools
import os
import re
import secrets
import sqlite3
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path

from flask import (Flask, abort, flash, g, jsonify, redirect, render_template,
                   request, send_from_directory, session, url_for)
from werkzeug.security import check_password_hash, generate_password_hash

import mathcore
import payments
from tools_meta import BY_ID, CATEGORIES, TOOLS

BASE_DIR = Path(__file__).resolve().parent
GRADE_NAMES = {1: "اول", 2: "دوم", 3: "سوم", 4: "چهارم", 5: "پنجم", 6: "ششم", 7: "هفتم", 8: "هشتم"}
JALALI_MONTHS = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
                 "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"]
USERNAME_RE = re.compile(r"^[A-Za-z0-9_]{3,24}$")
PHONE_RE = re.compile(r"^09\d{9}$")
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
_DIGITS = str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "01234567890123456789")

SCHEMA = """
CREATE TABLE IF NOT EXISTS users(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  contact TEXT,
  grade INTEGER,
  password_hash TEXT NOT NULL,
  is_admin INTEGER NOT NULL DEFAULT 0,
  sub_until TEXT,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS payments(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  ref TEXT NOT NULL UNIQUE,
  plan TEXT NOT NULL,
  amount INTEGER NOT NULL,
  gateway TEXT NOT NULL,
  authority TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL,
  paid_at TEXT
);
CREATE TABLE IF NOT EXISTS usage(
  user_id INTEGER NOT NULL REFERENCES users(id),
  tool_id TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 1,
  last_used TEXT NOT NULL,
  PRIMARY KEY(user_id, tool_id)
);
"""


# ---------------------------------------------------------------- زمان و تاریخ شمسی
def now_utc() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None, microsecond=0)


def iso(dt: datetime) -> str:
    return dt.isoformat(timespec="seconds")


def parse_iso(s: str | None) -> datetime | None:
    return datetime.fromisoformat(s) if s else None


def gregorian_to_jalali(gy: int, gm: int, gd: int):
    g_d_m = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334]
    if gy > 1600:
        jy, gy = 979, gy - 1600
    else:
        jy, gy = 0, gy - 621
    gy2 = gy + 1 if gm > 2 else gy
    days = 365 * gy + (gy2 + 3) // 4 - (gy2 + 99) // 100 + (gy2 + 399) // 400 - 80 + gd + g_d_m[gm - 1]
    jy += 33 * (days // 12053)
    days %= 12053
    jy += 4 * (days // 1461)
    days %= 1461
    if days > 365:
        jy += (days - 1) // 365
        days = (days - 1) % 365
    if days < 186:
        jm, jd = 1 + days // 31, 1 + days % 31
    else:
        jm, jd = 7 + (days - 186) // 30, 1 + (days - 186) % 30
    return jy, jm, jd


def jdate(value, with_time=False):
    """رشتهٔ ISO (UTC) را به تاریخ شمسی به وقت تهران تبدیل می‌کند."""
    dt = parse_iso(value) if isinstance(value, str) else value
    if not dt:
        return "—"
    dt = dt + timedelta(hours=3, minutes=30)
    jy, jm, jd = gregorian_to_jalali(dt.year, dt.month, dt.day)
    out = f"{jd} {JALALI_MONTHS[jm - 1]} {jy}"
    return f"{out} — {dt:%H:%M}" if with_time else out


# ---------------------------------------------------------------- ساخت برنامه
def create_app(test_config: dict | None = None) -> Flask:
    app = Flask(__name__, instance_path=str(BASE_DIR / "instance"))
    os.makedirs(app.instance_path, exist_ok=True)

    admin_usernames = {u.strip().lower() for u in os.environ.get("ADMIN_USERNAMES", "").split(",") if u.strip()}
    data_dir = Path(os.environ.get("DATA_DIR") or app.instance_path)
    data_dir.mkdir(parents=True, exist_ok=True)
    secret = os.environ.get("SECRET_KEY")
    if not secret:  # کلید یک‌بار ساخته و کنار دیتابیس نگه داشته می‌شود
        key_file = data_dir / "secret_key"
        if not key_file.exists():
            key_file.write_text(secrets.token_hex(32))
        secret = key_file.read_text().strip()

    app.config.update(
        SECRET_KEY=secret,
        DATABASE=str(data_dir / "app.db"),
        SITE_NAME="ریاضیک",
        SESSION_COOKIE_HTTPONLY=True,
        SESSION_COOKIE_SAMESITE="Lax",
        SESSION_COOKIE_SECURE=os.environ.get("COOKIE_SECURE") == "1",
        PERMANENT_SESSION_LIFETIME=timedelta(days=30),
        MAX_CONTENT_LENGTH=64 * 1024,
    )
    if test_config:
        app.config.update(test_config)

    if os.environ.get("TRUST_PROXY") == "1":  # پشت پراکسی (Render): IP، پروتکل و هاست واقعی
        from werkzeug.middleware.proxy_fix import ProxyFix
        app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1, x_host=1)

    app.jinja_env.filters["jdate"] = jdate
    app.jinja_env.filters["money"] = lambda v: f"{int(v):,}"
    app.jinja_env.filters["grade_name"] = lambda v: GRADE_NAMES.get(v, "—")

    # ------------------------------------------------ پایگاه‌داده
    def get_db() -> sqlite3.Connection:
        if "db" not in g:
            g.db = sqlite3.connect(app.config["DATABASE"], timeout=15)
            g.db.row_factory = sqlite3.Row
            g.db.execute("PRAGMA foreign_keys = ON")
        return g.db

    @app.teardown_appcontext
    def close_db(_exc):
        db = g.pop("db", None)
        if db is not None:
            db.close()

    def init_db():
        con = sqlite3.connect(app.config["DATABASE"], timeout=15)
        try:
            con.execute("PRAGMA journal_mode=WAL")  # خواندن و نوشتن هم‌زمان چند worker
            con.executescript(SCHEMA)
            con.commit()
        finally:
            con.close()

    init_db()

    # ------------------------------------------------ کاربر و اشتراک
    def current_user():
        if "user" not in g:
            uid = session.get("uid")
            g.user = get_db().execute("SELECT * FROM users WHERE id=?", (uid,)).fetchone() if uid else None
        return g.user

    def sub_active(user=None) -> bool:
        user = user if user is not None else current_user()
        until = parse_iso(user["sub_until"]) if user else None
        return bool(until and until > now_utc())

    def activate_subscription(user_id: int, days: int):
        db = get_db()
        row = db.execute("SELECT sub_until FROM users WHERE id=?", (user_id,)).fetchone()
        base = max(now_utc(), parse_iso(row["sub_until"]) or now_utc())
        db.execute("UPDATE users SET sub_until=? WHERE id=?", (iso(base + timedelta(days=days)), user_id))

    def login_required(view):
        @functools.wraps(view)
        def wrapped(*a, **kw):
            if not current_user():
                flash("برای استفاده از ابزارها ابتدا وارد حساب خود شوید یا ثبت‌نام کنید.", "info")
                return redirect(url_for("login", next=request.full_path.rstrip("?")))
            return view(*a, **kw)
        return wrapped

    def admin_required(view):
        @functools.wraps(view)
        def wrapped(*a, **kw):
            u = current_user()
            if not u:
                return redirect(url_for("login", next=request.path))
            if not u["is_admin"]:
                abort(403)
            return view(*a, **kw)
        return wrapped

    def safe_next(target: str | None) -> str:
        if target and target.startswith("/") and not target.startswith("//") and "\\" not in target:
            return target
        return url_for("dashboard")

    # ------------------------------------------------ CSRF و امنیت
    def csrf_token() -> str:
        if "csrf" not in session:
            session["csrf"] = secrets.token_urlsafe(32)
        return session["csrf"]

    @app.before_request
    def protect_post():
        if request.method == "POST":
            sent = request.form.get("csrf") or request.headers.get("X-CSRF", "")
            if not sent or not secrets.compare_digest(sent, session.get("csrf", "")):
                abort(400, "نشست شما منقضی شده است؛ صفحه را تازه‌سازی کنید.")

    @app.after_request
    def headers(resp):
        resp.headers["Content-Security-Policy"] = (
            "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; "
            "script-src 'self'; font-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
        )
        resp.headers["X-Content-Type-Options"] = "nosniff"
        resp.headers["X-Frame-Options"] = "DENY"
        resp.headers["Referrer-Policy"] = "same-origin"
        if request.endpoint in {"login", "register", "pay_page"} or (request.endpoint or "").startswith("premium"):
            resp.headers["Cache-Control"] = "no-store"
        return resp

    @app.context_processor
    def inject():
        u = current_user()
        return dict(me=u, sub_ok=sub_active(u) if u else False, csrf_token=csrf_token,
                    PLAN=payments.PLAN, GRADE_NAMES=GRADE_NAMES, CATEGORIES=CATEGORIES,
                    site_name=app.config["SITE_NAME"])

    # لغو سریع برای ورود ناموفق پشت‌سرهم
    fails: dict[tuple, list] = {}

    def too_many_fails(key) -> bool:
        cut = time.time() - 600
        fails[key] = [t for t in fails.get(key, []) if t > cut]
        return len(fails[key]) >= 6

    # ------------------------------------------------ صفحه‌های عمومی
    @app.route("/")
    def index():
        featured = [BY_ID[i] for i in ("gcd", "lcm", "pascal", "fraccompare", "triangle", "pythagoras")]
        return render_template("index.html", pascal_rows=mathcore.pascal(8), featured=featured,
                               tools_count=len(TOOLS), geo_count=sum(t["premium"] for t in TOOLS))

    @app.route("/healthz")
    def healthz():
        get_db().execute("SELECT 1").fetchone()
        return jsonify(status="ok")

    @app.route("/pricing")
    def pricing():
        geo = [t for t in TOOLS if t["premium"]]
        return render_template("pricing.html", geo=geo)

    @app.route("/register", methods=["GET", "POST"])
    def register():
        if current_user():
            return redirect(url_for("dashboard"))
        form = {}
        if request.method == "POST":
            form = {k: request.form.get(k, "").strip() for k in ("name", "username", "contact", "grade")}
            pw, pw2 = request.form.get("password", ""), request.form.get("password2", "")
            contact = form["contact"].translate(_DIGITS)
            errors = []
            if not 2 <= len(form["name"]) <= 60:
                errors.append("نام را بین ۲ تا ۶۰ حرف وارد کنید.")
            if not USERNAME_RE.match(form["username"]):
                errors.append("نام کاربری باید ۳ تا ۲۴ حرف انگلیسی، عدد یا _ باشد.")
            if contact and not (PHONE_RE.match(contact) or EMAIL_RE.match(contact)):
                errors.append("شمارهٔ موبایل (مثل 09123456789) یا ایمیل معتبر وارد کنید، یا خالی بگذارید.")
            if form["grade"] not in {str(i) for i in range(1, 9)} | {"0"}:
                errors.append("پایهٔ تحصیلی را انتخاب کنید.")
            if len(pw) < 8:
                errors.append("رمز عبور حداقل ۸ نویسه باشد.")
            if pw != pw2:
                errors.append("رمز عبور و تکرار آن یکسان نیست.")
            if pw and pw.lower() == form["username"].lower():
                errors.append("رمز عبور نباید با نام کاربری یکی باشد.")
            if not errors:
                db = get_db()
                try:
                    cur = db.execute(
                        "INSERT INTO users(name,username,contact,grade,password_hash,created_at) VALUES(?,?,?,?,?,?)",
                        (form["name"], form["username"], contact or None, int(form["grade"]) or None,
                         generate_password_hash(pw), iso(now_utc())),
                    )
                    db.commit()
                except sqlite3.IntegrityError:
                    errors.append("این نام کاربری قبلاً ثبت شده است.")
                else:
                    if form["username"].lower() in admin_usernames:
                        db.execute("UPDATE users SET is_admin=1 WHERE id=?", (cur.lastrowid,))
                        db.commit()
                    session.clear()
                    session["uid"] = cur.lastrowid
                    session.permanent = True
                    flash("ثبت‌نام انجام شد. خوش آمدید!", "ok")
                    return redirect(url_for("dashboard"))
            for e in errors:
                flash(e, "err")
        return render_template("auth.html", mode="register", form=form)

    @app.route("/login", methods=["GET", "POST"])
    def login():
        if current_user():
            return redirect(url_for("dashboard"))
        nxt = request.args.get("next") or request.form.get("next")
        if request.method == "POST":
            username = request.form.get("username", "").strip()
            key = (request.remote_addr, username.lower())
            if too_many_fails(key):
                flash("تلاش‌های ناموفق زیاد بود؛ ده دقیقه بعد دوباره امتحان کنید.", "err")
            else:
                user = get_db().execute("SELECT * FROM users WHERE username=?", (username,)).fetchone()
                if user and check_password_hash(user["password_hash"], request.form.get("password", "")):
                    fails.pop(key, None)
                    keep = session.get("csrf")
                    session.clear()
                    session["csrf"] = keep or secrets.token_urlsafe(32)
                    session["uid"] = user["id"]
                    session.permanent = True
                    return redirect(safe_next(nxt))
                fails.setdefault(key, []).append(time.time())
                flash("نام کاربری یا رمز عبور درست نیست.", "err")
        return render_template("auth.html", mode="login", form={}, next=nxt or "")

    @app.route("/logout", methods=["POST"])
    def logout():
        session.clear()
        flash("از حساب خود خارج شدید.", "info")
        return redirect(url_for("index"))

    # ------------------------------------------------ ابزارها
    @app.route("/tools")
    @login_required
    def tools():
        return render_template("tools.html", tools=TOOLS)

    @app.route("/tool/<tid>")
    @login_required
    def tool(tid):
        t = BY_ID.get(tid)
        if not t:
            abort(404)
        locked = t["premium"] and not sub_active()
        if not locked:
            get_db().execute(
                "INSERT INTO usage(user_id,tool_id,count,last_used) VALUES(?,?,1,?) "
                "ON CONFLICT(user_id,tool_id) DO UPDATE SET count=count+1, last_used=excluded.last_used",
                (current_user()["id"], tid, iso(now_utc())),
            )
            get_db().commit()
        related = [x for x in TOOLS if x["cat"] == t["cat"] and x["id"] != tid][:4]
        return render_template("tool.html", t=t, locked=locked, related=related)

    @app.route("/premium/geo.js")
    @login_required
    def premium_geo():
        if not sub_active():
            abort(403)
        resp = send_from_directory(BASE_DIR / "private", "tools_geo.js", mimetype="text/javascript")
        resp.headers["Cache-Control"] = "private, no-store"
        return resp

    @app.route("/practice")
    @login_required
    def practice():
        return render_template("practice.html")

    @app.route("/formulas")
    @login_required
    def formulas():
        return render_template("formulas.html")

    @app.route("/dashboard")
    @login_required
    def dashboard():
        db, u = get_db(), current_user()
        recent = db.execute(
            "SELECT tool_id,count,last_used FROM usage WHERE user_id=? ORDER BY last_used DESC LIMIT 8", (u["id"],)
        ).fetchall()
        pays = db.execute("SELECT * FROM payments WHERE user_id=? ORDER BY id DESC LIMIT 10", (u["id"],)).fetchall()
        recent_tools = [(BY_ID[r["tool_id"]], r) for r in recent if r["tool_id"] in BY_ID]
        return render_template("dashboard.html", recent=recent_tools, pays=pays, until=u["sub_until"])

    # ------------------------------------------------ پرداخت
    def gateway():
        if "gateway" not in app.config:
            app.config["gateway"] = payments.get_gateway()
        return app.config["gateway"]

    @app.route("/checkout", methods=["POST"])
    @login_required
    def checkout():
        gw, u = gateway(), current_user()
        ref = secrets.token_urlsafe(9)
        db = get_db()
        db.execute(
            "INSERT INTO payments(user_id,ref,plan,amount,gateway,status,created_at) VALUES(?,?,?,?,?,'pending',?)",
            (u["id"], ref, payments.PLAN["code"], payments.PLAN["price_toman"], gw.name, iso(now_utc())),
        )
        res = gw.start(ref, payments.PLAN["price_toman"], url_for("pay_callback", _external=True),
                       f"{payments.PLAN['title']} — {u['username']}")
        if not res.ok:
            db.execute("UPDATE payments SET status='failed' WHERE ref=?", (ref,))
            db.commit()
            flash(res.error or "شروع پرداخت ناموفق بود.", "err")
            return redirect(url_for("pricing"))
        db.execute("UPDATE payments SET authority=? WHERE ref=?", (res.authority, ref))
        db.commit()
        return redirect(res.redirect_url)

    def own_pending_payment(ref):
        row = get_db().execute("SELECT * FROM payments WHERE ref=? AND user_id=?", (ref, current_user()["id"])).fetchone()
        if not row:
            abort(404)
        return row

    @app.route("/pay/<ref>")
    @login_required
    def pay_page(ref):
        pay = own_pending_payment(ref)
        if pay["gateway"] != "mock":
            abort(404)
        return render_template("pay.html", pay=pay)

    @app.route("/pay/<ref>/confirm", methods=["POST"])
    @login_required
    def pay_confirm(ref):
        pay = own_pending_payment(ref)
        if pay["gateway"] != "mock" or pay["status"] != "pending":
            abort(400, "این پرداخت قابل تغییر نیست.")
        db = get_db()
        if request.form.get("result") == "ok":
            db.execute("UPDATE payments SET status='paid', paid_at=? WHERE id=?", (iso(now_utc()), pay["id"]))
            activate_subscription(pay["user_id"], payments.PLAN["days"])
            db.commit()
            flash("پرداخت آزمایشی موفق بود و اشتراک ماهانه فعال شد.", "ok")
        else:
            db.execute("UPDATE payments SET status='cancelled' WHERE id=?", (pay["id"],))
            db.commit()
            flash("پرداخت لغو شد.", "info")
        return redirect(url_for("dashboard"))

    @app.route("/pay/callback")
    @login_required
    def pay_callback():
        """بازگشت از درگاه واقعی (زرین‌پال)."""
        authority, status = request.args.get("Authority", ""), request.args.get("Status", "")
        db = get_db()
        pay = db.execute("SELECT * FROM payments WHERE authority=? AND user_id=?",
                         (authority, current_user()["id"])).fetchone()
        if not pay or pay["status"] != "pending":
            abort(404)
        if status == "OK" and gateway().verify(authority, pay["amount"]):
            db.execute("UPDATE payments SET status='paid', paid_at=? WHERE id=?", (iso(now_utc()), pay["id"]))
            activate_subscription(pay["user_id"], payments.PLAN["days"])
            flash("پرداخت با موفقیت تأیید شد و اشتراک فعال شد.", "ok")
        else:
            db.execute("UPDATE payments SET status='failed' WHERE id=?", (pay["id"],))
            flash("پرداخت ناموفق بود یا لغو شد.", "err")
        db.commit()
        return redirect(url_for("dashboard"))

    # ------------------------------------------------ API پایتونی
    def _nums(name, lo=2, hi=6):
        parts = [p for p in re.split(r"[,\s،]+", (request.args.get(name) or "").translate(_DIGITS)) if p]
        if not lo <= len(parts) <= hi:
            raise mathcore.MathInputError(f"بین {lo} تا {hi} عدد وارد کنید.")
        vals = [mathcore._need_int(p, "عدد", 1, 10**15) for p in parts]
        return vals

    @app.route("/api/v1/<op>")
    @login_required
    def api(op):
        a = request.args
        try:
            if op == "gcd":
                v = _nums("nums")
                out = {"gcd": mathcore.gcd_many(v)}
            elif op == "lcm":
                v = _nums("nums")
                out = {"lcm": mathcore.lcm_many(v)}
            elif op == "factor":
                n = mathcore._need_int((a.get("n") or "").translate(_DIGITS), "n", 2, mathcore.MAX_FACTOR)
                out = {"n": n, "factors": mathcore.factorize(n)}
            elif op == "divisors":
                n = mathcore._need_int((a.get("n") or "").translate(_DIGITS), "n", 1, mathcore.MAX_FACTOR)
                out = {"n": n, "divisors": mathcore.divisors(n)}
            elif op == "sieve":
                out = {"primes": mathcore.sieve((a.get("n") or "").translate(_DIGITS))}
            elif op == "pascal":
                out = {"rows": mathcore.pascal((a.get("rows") or "").translate(_DIGITS))}
            elif op == "fraction":
                out = {"result": mathcore.frac_op(a.get("a", ""), a.get("b", ""), a.get("op", ""))}
            elif op == "linear":
                kind, x = mathcore.solve_linear(*(a.get(k, "0") for k in "abcd"))
                out = {"kind": kind, "x": x}
            elif op == "system":
                kind, xy = mathcore.solve_system(*(a.get(k, "0") for k in ("a1", "b1", "c1", "a2", "b2", "c2")))
                out = {"kind": kind, "xy": xy}
            elif op == "stats":
                data = [p for p in re.split(r"[,\s،]+", (a.get("data") or "").translate(_DIGITS)) if p]
                if len(data) > 500:
                    raise mathcore.MathInputError("حداکثر ۵۰۰ داده مجاز است.")
                out = mathcore.describe(data)
            else:
                abort(404)
        except mathcore.MathInputError as e:
            return jsonify(ok=False, error=str(e)), 400
        return jsonify(ok=True, **mathcore.fraction_to_json(out))

    # ------------------------------------------------ مدیریت
    @app.route("/admin")
    @admin_required
    def admin():
        db = get_db()
        stats = dict(
            users=db.execute("SELECT COUNT(*) FROM users").fetchone()[0],
            subs=db.execute("SELECT COUNT(*) FROM users WHERE sub_until > ?", (iso(now_utc()),)).fetchone()[0],
            revenue=db.execute("SELECT COALESCE(SUM(amount),0) FROM payments WHERE status='paid'").fetchone()[0],
        )
        users = db.execute("SELECT * FROM users ORDER BY id DESC LIMIT 50").fetchall()
        pays = db.execute("SELECT p.*, u.username FROM payments p JOIN users u ON u.id=p.user_id "
                          "ORDER BY p.id DESC LIMIT 30").fetchall()
        return render_template("admin.html", stats=stats, users=users, pays=pays)

    @app.route("/admin/grant", methods=["POST"])
    @admin_required
    def admin_grant():
        db = get_db()
        user = db.execute("SELECT id FROM users WHERE username=?", (request.form.get("username", "").strip(),)).fetchone()
        try:
            days = int(request.form.get("days", "0"))
        except ValueError:
            days = 0
        if not user or not 1 <= days <= 365:
            flash("نام کاربری یا تعداد روز معتبر نیست.", "err")
        else:
            activate_subscription(user["id"], days)
            db.commit()
            flash(f"{days} روز اشتراک اضافه شد.", "ok")
        return redirect(url_for("admin"))

    # ------------------------------------------------ خطاها
    @app.errorhandler(400)
    @app.errorhandler(403)
    @app.errorhandler(404)
    @app.errorhandler(413)
    def http_error(e):
        msgs = {400: "درخواست نامعتبر است.", 403: "اجازهٔ دسترسی ندارید.",
                404: "صفحه‌ای که دنبالش بودید پیدا نشد.", 413: "درخواست بیش از حد بزرگ است."}
        desc = getattr(e, "description", "") or ""
        detail = desc if e.code == 400 and re.search(r"[؀-ۿ]", desc) else msgs[e.code]
        return render_template("error.html", code=e.code, msg=detail), e.code

    # ------------------------------------------------ فرمان‌های خط فرمان
    @app.cli.command("make-admin")
    def make_admin():
        """flask --app app make-admin  (نام کاربری از ورودی پرسیده می‌شود)"""
        name = input("نام کاربری: ").strip()
        db = sqlite3.connect(app.config["DATABASE"])
        n = db.execute("UPDATE users SET is_admin=1 WHERE username=?", (name,)).rowcount
        db.commit()
        print("انجام شد." if n else "کاربری با این نام نیست.")

    return app


app = create_app()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 5000)), debug=os.environ.get("FLASK_DEBUG") == "1")
