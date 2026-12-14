from pathlib import Path


def test_dockerfiles_exist_for_backend_and_frontend():
    root = Path(__file__).parents[2]

    assert (root / "backend" / "Dockerfile").exists()
    assert (root / "frontend" / "Dockerfile").exists()


def test_backend_dockerfile_copies_app_and_seed_data_from_root_context():
    root = Path(__file__).parents[2]
    dockerfile = (root / "backend" / "Dockerfile").read_text(encoding="utf-8")
    compose = (root / "docker-compose.yml").read_text(encoding="utf-8")

    assert "ARG PYTHON_IMAGE=python:3.11-slim" in dockerfile
    assert "FROM ${PYTHON_IMAGE}" in dockerfile
    assert "COPY backend/pyproject.toml ./" in dockerfile
    assert "COPY backend/app ./app" in dockerfile
    assert "COPY data/seed /data/seed" in dockerfile
    assert "dockerfile: backend/Dockerfile" in compose
    assert "PYTHON_IMAGE: ${PYTHON_IMAGE:-python:3.11-slim}" in compose
    assert "image: ${POSTGRES_IMAGE:-postgres:16}" in compose
    assert "image: ${REDIS_IMAGE:-redis:7}" in compose
    assert "SEED_DIR: /data/seed" in compose
    assert '"${BACKEND_PORT:-8000}:8000"' in compose
    assert '"${FRONTEND_PORT:-3000}:3000"' in compose
    assert '"${POSTGRES_PORT:-5432}:5432"' in compose
    assert '"${REDIS_PORT:-6379}:6379"' in compose
    assert 'ENABLE_SCHEDULER: "${ENABLE_SCHEDULER:-false}"' in compose
    assert 'AUTO_SEED: "${AUTO_SEED:-true}"' in compose
    assert 'DATABASE_URL: "${DATABASE_URL:-' in compose
    assert "NEXT_PUBLIC_API_BASE_URL: http://localhost:${BACKEND_PORT:-8000}" in compose


def test_dockerignore_files_exclude_heavy_local_artifacts():
    root = Path(__file__).parents[2]

    backend_ignore = (root / "backend" / ".dockerignore").read_text(encoding="utf-8")
    frontend_ignore = (root / "frontend" / ".dockerignore").read_text(encoding="utf-8")
    root_ignore = (root / ".dockerignore").read_text(encoding="utf-8")

    assert "__pycache__/" in backend_ignore
    assert ".pytest_cache/" in backend_ignore
    assert "node_modules/" in frontend_ignore
    assert ".next/" in frontend_ignore
    assert "frontend/node_modules/" in root_ignore
