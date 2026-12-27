"""تست‌های سمت سرور.  اجرا:  python -m unittest discover -s tests -v"""
import os
import re
import sys
import sqlite3
import tempfile
import unittest
import warnings

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import mathcore  # noqa: E402
from app import create_app  # noqa: E402


class Base(unittest.TestCase):
    def setUp(self):
        warnings.simplefilter("ignore", ResourceWarning)
        self.tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
        self.tmp.close()
        self.app = create_app({"TESTING": True, "DATABASE": self.tmp.name})
        self.c = self.app.test_client()

    def tearDown(self):
        os.unlink(self.tmp.name)

    def sql(self, query, *args):
        con = sqlite3.connect(self.tmp.name)
        try:
            rows = con.execute(query, args).fetchall()
            con.commit()
            return rows
        finally:
            con.close()

    def token(self, path="/register"):
        html = self.c.get(path).get_data(as_text=True)
        return re.search(r'name="csrf" value="([^"]+)"', html).group(1)

    def register(self, username="ali_1", pw="password123", client=None, grade="8"):
        c = client or self.c
        tok = re.search(r'name="csrf" value="([^"]+)"', c.get("/register").get_data(as_text=True)).group(1)
        return c.post("/register", data={"csrf": tok, "name": "علی رضایی", "username": username, "contact": "09123456789",
                                          "grade": grade, "password": pw, "password2": pw})

    def post(self, path, data=None, client=None):
        c = client or self.c
        tok = re.search(r'name="csrf" value="([^"]+)"', c.get("/pricing").get_data(as_text=True))
        data = dict(data or {})
        data["csrf"] = tok.group(1) if tok else c.get("/login").get_data(as_text=True).split('name="csrf" value="')[1].split('"')[0]
        return c.post(path, data=data)


class PublicAndAuth(Base):
    def test_public_pages(self):
        for p in ("/", "/pricing", "/login", "/register"):
            self.assertEqual(self.c.get(p).status_code, 200, p)

    def test_tools_need_login(self):
        for p in ("/tools", "/tool/gcd", "/practice", "/formulas", "/dashboard", "/api/v1/gcd?nums=4,6"):
            r = self.c.get(p)
            self.assertEqual(r.status_code, 302, p)
            self.assertIn("/login", r.headers["Location"])

    def test_register_validation(self):
        r = self.register(username="a b", pw="123")
        self.assertEqual(r.status_code, 200)
        html = r.get_data(as_text=True)
        self.assertIn("نام کاربری باید", html)
        self.assertIn("حداقل ۸", html)

    def test_register_login_logout_flow(self):
        r = self.register()
        self.assertEqual(r.status_code, 302)
        self.assertEqual(self.c.get("/tools").status_code, 200)
        self.assertEqual(self.register(client=self.app.test_client()).status_code, 200)  # نام کاربری تکراری
        self.post("/logout")
        self.assertEqual(self.c.get("/tools").status_code, 302)
        tok = self.token("/login")
        bad = self.c.post("/login", data={"csrf": tok, "username": "ali_1", "password": "wrongpass"})
        self.assertIn("درست نیست", bad.get_data(as_text=True))
        ok = self.c.post("/login", data={"csrf": tok, "username": "ALI_1", "password": "password123"})
        self.assertEqual(ok.status_code, 302)

    def test_csrf_required(self):
        self.assertEqual(self.c.post("/register", data={"username": "x"}).status_code, 400)
        self.assertEqual(self.c.post("/logout").status_code, 400)

    def test_open_redirect_blocked(self):
        self.register()
        self.post("/logout")
        tok = self.token("/login")
        r = self.c.post("/login", data={"csrf": tok, "username": "ali_1", "password": "password123", "next": "//evil.com"})
        self.assertNotIn("evil.com", r.headers["Location"])
        self.post("/logout")
        tok = self.token("/login")
        r = self.c.post("/login", data={"csrf": tok, "username": "ali_1", "password": "password123", "next": "/tools"})
        self.assertTrue(r.headers["Location"].endswith("/tools"))

    def test_login_throttle(self):
        self.register()
        self.post("/logout")
        tok = self.token("/login")
        for _ in range(6):
            self.c.post("/login", data={"csrf": tok, "username": "ali_1", "password": "bad-bad-bad"})
        r = self.c.post("/login", data={"csrf": tok, "username": "ali_1", "password": "password123"})
        self.assertIn("ده دقیقه", r.get_data(as_text=True))

    def test_security_headers(self):
        h = self.c.get("/").headers
        self.assertIn("default-src 'self'", h["Content-Security-Policy"])
        self.assertEqual(h["X-Content-Type-Options"], "nosniff")


class Subscription(Base):
    def setUp(self):
        super().setUp()
        self.register()

    def test_free_tool_open_and_premium_locked(self):
        self.assertEqual(self.c.get("/tool/gcd").status_code, 200)
        html = self.c.get("/tool/triangle").get_data(as_text=True)
        self.assertIn("ویژهٔ مشترکان", html)
        self.assertNotIn("premium/geo.js", html)
        self.assertEqual(self.c.get("/premium/geo.js").status_code, 403)
        self.assertEqual(self.c.get("/tool/nope").status_code, 404)

    def test_checkout_confirm_unlocks_premium(self):
        r = self.post("/checkout")
        self.assertEqual(r.status_code, 302)
        pay_url = r.headers["Location"]
        self.assertTrue(pay_url.startswith("/pay/"))
        self.assertIn("درگاه آزمایشی", self.c.get(pay_url).get_data(as_text=True))
        ok = self.post(pay_url + "/confirm", {"result": "ok"})
        self.assertEqual(ok.status_code, 302)
        js = self.c.get("/premium/geo.js")
        self.assertEqual(js.status_code, 200)
        self.assertIn("MK.add('triangle'", js.get_data(as_text=True))
        self.assertIn("no-store", js.headers["Cache-Control"])
        js.close()
        html = self.c.get("/tool/triangle").get_data(as_text=True)
        self.assertIn("premium/geo.js", html)
        self.assertNotIn("ویژهٔ مشترکان", html)
        # دوباره تأیید کردن همان پرداخت ممکن نیست (جلوگیری از تمدید رایگان)
        again = self.post(pay_url + "/confirm", {"result": "ok"})
        self.assertEqual(again.status_code, 400)

    def test_cancel_keeps_locked(self):
        pay_url = self.post("/checkout").headers["Location"]
        self.post(pay_url + "/confirm", {"result": "cancel"})
        self.assertEqual(self.c.get("/premium/geo.js").status_code, 403)

    def test_renewal_extends_not_resets(self):
        for _ in range(2):
            pay_url = self.post("/checkout").headers["Location"]
            self.post(pay_url + "/confirm", {"result": "ok"})
        from app import parse_iso, now_utc
        until = parse_iso(self.sql("select sub_until from users")[0][0])
        self.assertGreater((until - now_utc()).days, 58)

    def test_other_user_cannot_touch_payment(self):
        pay_url = self.post("/checkout").headers["Location"]
        other = self.app.test_client()
        self.register("bob_2", client=other)
        self.assertEqual(other.get(pay_url).status_code, 404)
        tok = re.search(r'name="csrf" value="([^"]+)"', other.get("/pricing").get_data(as_text=True)).group(1)
        self.assertEqual(other.post(pay_url + "/confirm", data={"csrf": tok, "result": "ok"}).status_code, 404)

    def test_expired_subscription_locks_again(self):
        pay_url = self.post("/checkout").headers["Location"]
        self.post(pay_url + "/confirm", {"result": "ok"})
        self.sql("update users set sub_until='2000-01-01T00:00:00'")
        self.assertEqual(self.c.get("/premium/geo.js").status_code, 403)

    def test_admin_forbidden_for_normal_user(self):
        self.assertEqual(self.c.get("/admin").status_code, 403)
        self.assertEqual(self.post("/admin/grant", {"username": "ali_1", "days": "30"}).status_code, 403)

    def test_admin_can_grant(self):
        self.sql("update users set is_admin=1")
        self.assertEqual(self.c.get("/admin").status_code, 200)
        self.post("/admin/grant", {"username": "ali_1", "days": "10"})
        r = self.c.get("/premium/geo.js")
        self.assertEqual(r.status_code, 200)
        r.close()


class Api(Base):
    def setUp(self):
        super().setUp()
        self.register()

    def j(self, url):
        r = self.c.get(url)
        return r.status_code, r.get_json()

    def test_math_endpoints(self):
        self.assertEqual(self.j("/api/v1/gcd?nums=48,36,60")[1]["gcd"], 12)
        self.assertEqual(self.j("/api/v1/lcm?nums=12،18،30")[1]["lcm"], 180)
        self.assertEqual(self.j("/api/v1/gcd?nums=۴۸ ۳۶")[1]["gcd"], 12)
        self.assertEqual(self.j("/api/v1/factor?n=360")[1]["factors"], {"2": 3, "3": 2, "5": 1})
        self.assertEqual(self.j("/api/v1/divisors?n=28")[1]["divisors"], [1, 2, 4, 7, 14, 28])
        self.assertEqual(self.j("/api/v1/pascal?rows=5")[1]["rows"][4], [1, 4, 6, 4, 1])
        self.assertEqual(self.j("/api/v1/fraction?a=3/4&b=5/6&op=%2B")[1]["result"], "19/12")
        self.assertEqual(self.j("/api/v1/linear?a=5&b=-3&c=2&d=9")[1]["x"], "4")
        self.assertEqual(self.j("/api/v1/system?a1=2&b1=3&c1=12&a2=1&b2=-1&c2=1")[1]["xy"], ["3", "2"])
        self.assertEqual(self.j("/api/v1/stats?data=3,7,7,2,9")[1]["mean"], "28/5")
        self.assertEqual(len(self.j("/api/v1/sieve?n=100")[1]["primes"]), 25)

    def test_bad_input_is_400_json(self):
        for u in ("/api/v1/gcd?nums=abc", "/api/v1/gcd?nums=5", "/api/v1/factor?n=1", "/api/v1/factor?n=99999999999999999999",
                  "/api/v1/fraction?a=1/0&b=1&op=%2B", "/api/v1/fraction?a=1&b=0&op=/", "/api/v1/sieve?n=99999999"):
            code, body = self.j(u)
            self.assertEqual(code, 400, u)
            self.assertFalse(body["ok"])
        self.assertEqual(self.c.get("/api/v1/unknown").status_code, 404)

    def test_api_infinite_and_none(self):
        self.assertEqual(self.j("/api/v1/linear?a=2&b=4&c=2&d=4")[1]["kind"], "infinite")
        self.assertEqual(self.j("/api/v1/linear?a=2&b=4&c=2&d=9")[1]["kind"], "none")
        self.assertEqual(self.j("/api/v1/system?a1=1&b1=2&c1=4&a2=2&b2=4&c2=9")[1]["kind"], "none")


class Core(unittest.TestCase):
    def test_functions(self):
        self.assertEqual(mathcore.lcm_many([4, 6, 10]), 60)
        self.assertEqual(mathcore.euclid_steps(48, 18)[-1][3], 0)
        self.assertEqual(mathcore.factorize(97), {97: 1})
        self.assertEqual(mathcore.describe([1, 2, 2, 3, 10])["median"], 2)
        with self.assertRaises(mathcore.MathInputError):
            mathcore.pascal(0)


class Deploy(unittest.TestCase):
    """رفتارهای مخصوص استقرار (Render): سلامت‌سنجی، مسیر داده، مدیر از env، پشت پراکسی."""

    def make(self, env, **cfg):
        old = {k: os.environ.get(k) for k in env}
        os.environ.update(env)
        self.addCleanup(lambda: [os.environ.pop(k, None) if v is None else os.environ.__setitem__(k, v) for k, v in old.items()])
        warnings.simplefilter("ignore", ResourceWarning)
        return create_app({"TESTING": True, **cfg})

    def test_healthz_needs_no_login(self):
        with tempfile.TemporaryDirectory() as d:
            app = self.make({"DATA_DIR": d})
            r = app.test_client().get("/healthz")
            self.assertEqual((r.status_code, r.get_json()), (200, {"status": "ok"}))

    def test_data_dir_holds_db_and_key(self):
        with tempfile.TemporaryDirectory() as d:
            os.environ.pop("SECRET_KEY", None)
            app = self.make({"DATA_DIR": os.path.join(d, "nested")})
            self.assertTrue(os.path.exists(os.path.join(d, "nested", "app.db")))
            self.assertTrue(os.path.exists(os.path.join(d, "nested", "secret_key")))
            with sqlite3.connect(app.config["DATABASE"]) as con:
                self.assertEqual(con.execute("PRAGMA journal_mode").fetchone()[0], "wal")

    def test_admin_usernames_env(self):
        with tempfile.TemporaryDirectory() as d:
            app = self.make({"DATA_DIR": d, "ADMIN_USERNAMES": "Boss, other"})
            for name, expect in (("boss", 1), ("plain", 0)):
                c = app.test_client()
                tok = re.search(r'name="csrf" value="([^"]+)"', c.get("/register").get_data(as_text=True)).group(1)
                c.post("/register", data={"csrf": tok, "name": "تست", "username": name, "grade": "8", "password": "password123", "password2": "password123"})
                self.assertEqual(c.get("/admin").status_code, 200 if expect else 403, name)

    def test_behind_proxy(self):
        with tempfile.TemporaryDirectory() as d:
            app = self.make({"DATA_DIR": d, "TRUST_PROXY": "1", "COOKIE_SECURE": "1"})
            r = app.test_client().get("/register", headers={"X-Forwarded-Proto": "https", "X-Forwarded-For": "5.6.7.8"})
            self.assertEqual(r.status_code, 200)
            self.assertIn("Secure", r.headers.get("Set-Cookie", ""))


if __name__ == "__main__":
    unittest.main()
