"""
config.py — Centralised settings loaded from backend/.env
All other modules import from here. Never read os.environ directly elsewhere.
"""
from pydantic_settings import BaseSettings, SettingsConfigDict
from functools import lru_cache


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # ── App ────────────────────────────────────────────────
    app_env: str = "development"
    secret_key: str = "changeme"
    log_level: str = "INFO"
    cors_origins: str = "http://localhost:5173,http://localhost:5178,http://localhost:3000,http://localhost:5174,http://localhost:5175"

    # ── Database ───────────────────────────────────────────
    database_url: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/resume_analyzer"

    # ── File Storage ──────────────────────────────────────
    upload_dir: str = "./uploads"
    max_upload_size_mb: int = 10

    # ── Stage 3: Email ────────────────────────────────────
    smtp_host: str = "smtp.gmail.com"
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_use_tls: bool = True
    email_from: str = "noreply@resumeanalyzer.com"
    email_from_name: str = "Resume Analyzer"
    hr_email: str = ""
    digest_cron: str = "0 9 * * 1"

    # ── Stage 4A: ChromaDB ────────────────────────────────
    chroma_persist_dir: str = "./chroma_data"
    chroma_resume_collection: str = "resumes"
    chroma_jd_collection: str = "jds"

    # ── Stage 4B: Gemini ──────────────────────────────────
    gemini_api_key: str = ""
    gemini_model: str = "gemini-1.5-flash"
    gemini_timeout: int = 30

    @property
    def cors_origins_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",")]


@lru_cache
def get_settings() -> Settings:
    return Settings()
