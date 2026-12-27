"""لایهٔ پرداخت.

فعلاً فقط درگاه آزمایشی (mock) فعال است؛ هیچ پولی جابه‌جا نمی‌شود.
وقتی API بانک/زرین‌پال را گرفتید:
  1) در محیط اجرا PAYMENT_GATEWAY=zarinpal و ZARINPAL_MERCHANT_ID=... را تنظیم کنید.
  2) کلاس ZarinPalGateway را روی درگاه واقعی تست کنید (کد آن با مستندات عمومی
     زرین‌پال نوشته شده ولی در این پروژه روی درگاه واقعی آزمایش نشده است).
"""
from __future__ import annotations

import json
import os
import urllib.request
from dataclasses import dataclass

PLAN = {
    "code": "monthly_trial",
    "title": "اشتراک ماهانه (آزمایشی)",
    "price_toman": 200_000,
    "days": 30,
}


@dataclass
class StartResult:
    ok: bool
    redirect_url: str = ""
    authority: str = ""
    error: str = ""


class MockGateway:
    """درگاه شبیه‌ساز: کاربر به صفحهٔ داخلی /pay/<ref> می‌رود و خودش نتیجه را انتخاب می‌کند."""

    name = "mock"
    is_mock = True

    def start(self, ref: str, amount_toman: int, callback_url: str, description: str) -> StartResult:
        return StartResult(True, redirect_url=f"/pay/{ref}", authority=f"MOCK-{ref}")

    def verify(self, authority: str, amount_toman: int) -> bool:
        return authority.startswith("MOCK-")


class ZarinPalGateway:
    """اسکلت اتصال به زرین‌پال (v4). مبلغ در API به ریال است."""

    name = "zarinpal"
    is_mock = False
    API = "https://payment.zarinpal.com/pg/v4/payment"
    PAY = "https://payment.zarinpal.com/pg/StartPay/"

    def __init__(self, merchant_id: str):
        self.merchant_id = merchant_id

    def _post(self, path: str, payload: dict) -> dict:
        req = urllib.request.Request(
            f"{self.API}/{path}.json",
            data=json.dumps(payload).encode(),
            headers={"Content-Type": "application/json", "Accept": "application/json"},
        )
        with urllib.request.urlopen(req, timeout=15) as r:  # noqa: S310 (آدرس ثابت و https)
            return json.loads(r.read().decode())

    def start(self, ref, amount_toman, callback_url, description) -> StartResult:
        try:
            res = self._post(
                "request",
                {
                    "merchant_id": self.merchant_id,
                    "amount": amount_toman * 10,
                    "callback_url": callback_url,
                    "description": description,
                },
            )
            data = res.get("data") or {}
            if data.get("code") == 100:
                return StartResult(True, redirect_url=self.PAY + data["authority"], authority=data["authority"])
            return StartResult(False, error="درگاه درخواست را نپذیرفت.")
        except Exception:
            return StartResult(False, error="ارتباط با درگاه برقرار نشد.")

    def verify(self, authority, amount_toman) -> bool:
        try:
            res = self._post(
                "verify",
                {"merchant_id": self.merchant_id, "amount": amount_toman * 10, "authority": authority},
            )
            return (res.get("data") or {}).get("code") in (100, 101)
        except Exception:
            return False


def get_gateway():
    mode = os.environ.get("PAYMENT_GATEWAY", "mock").lower()
    if mode == "zarinpal":
        merchant = os.environ.get("ZARINPAL_MERCHANT_ID", "")
        if not merchant:
            raise RuntimeError("ZARINPAL_MERCHANT_ID تنظیم نشده است.")
        return ZarinPalGateway(merchant)
    return MockGateway()
