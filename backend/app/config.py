from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "sqlite+aiosqlite:///./giftcard_data.db"
    storage_path: str = "./storage"
    cors_origins: list[str] = [
        "http://localhost:5173",
        "http://localhost:5174",
        "http://localhost:8000",   # 打包發布模式（前後端同 port）
    ]

    class Config:
        env_file = ".env"


settings = Settings()
