"""
Configuration module.
Loads environment variables and provides settings object.
"""
from pydantic_settings import BaseSettings
from pydantic import Field
from typing import Optional
import os
from pathlib import Path

# Load .env file
from dotenv import load_dotenv
env_path = Path(__file__).parent / ".env.local"
if not env_path.exists():
    env_path = Path(__file__).parent / ".env"
load_dotenv(env_path)


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""
    
    # API Configuration
    api_base_url: str = Field(default="http://localhost:3000", alias="API_BASE_URL")
    api_secret_key: str = Field(alias="API_SECRET_KEY")
    
    # Google Gemini
    google_gemini_api_key: str = Field(alias="GOOGLE_GEMINI_API_KEY")
    
    # User for AI analysis
    default_user_id: Optional[str] = Field(default=None, alias="DEFAULT_USER_ID")
    
    # Scraper settings
    scraper_interval_hours: int = Field(default=4, alias="SCRAPER_INTERVAL_HOURS")
    log_level: str = Field(default="INFO", alias="LOG_LEVEL")
    
    # User profile for matching (can be customized)
    user_skills: list[str] = Field(
        default=[
            "JavaScript", "TypeScript", "React", "Next.js", "Node.js",
            "Python", "SQL", "PostgreSQL", "Git", "HTML", "CSS"
        ],
        description="Skills do usuário para cálculo de compatibilidade"
    )
    user_experience_years: int = Field(default=1)
    user_location: str = Field(default="Dublin, Ireland")
    
    class Config:
        env_file = ".env.local" if (Path(__file__).parent / ".env.local").exists() else ".env"
        extra = "ignore"


# Singleton settings instance
settings = Settings()
