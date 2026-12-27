"""نقطهٔ ورود برای سرور تولید:  gunicorn -w 3 -b 0.0.0.0:8000 wsgi:app"""
from app import app  # noqa: F401
