import sys
try:
    import fastapi
    print("fastapi", fastapi.__version__)
except Exception as exc:  # noqa
    print("fastapi MISSING", exc)
try:
    import uvicorn
    print("uvicorn", uvicorn.__version__)
except Exception as exc:  # noqa
    print("uvicorn MISSING", exc)
print("python", sys.version.split()[0])
