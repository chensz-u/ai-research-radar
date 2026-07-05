ARG PYTHON_IMAGE=python:3.11-slim
FROM ${PYTHON_IMAGE}

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

COPY backend/pyproject.toml ./
RUN pip install --no-cache-dir fastapi uvicorn sqlalchemy alembic "psycopg[binary]" pydantic pydantic-settings python-multipart redis apscheduler httpx

COPY backend/app ./app
COPY data/seed /data/seed

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
