from pathlib import Path


def test_readme_documents_container_startup_and_smoke_test():
    readme = (Path(__file__).parents[2] / "README.md").read_text(encoding="utf-8")

    assert "AI Research Radar" in readme
    assert "docker compose build" in readme
    assert "docker compose up -d" in readme
    assert "AUTO_SEED" in readme
    assert "ENABLE_SCHEDULER" in readme
    assert "SEED_DIR" in readme
    assert "PYTHON_IMAGE" in readme
    assert "NODE_IMAGE" in readme
    assert "POSTGRES_IMAGE" in readme
    assert "REDIS_IMAGE" in readme
    assert "python -m scripts.smoke_ingestion" in readme
