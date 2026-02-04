"""
HTTP client for communicating with the Next.js API.
"""
import httpx
from typing import Any
from config import settings
from utils.logger import logger


class APIClient:
    """Client for interacting with the Job Finder AI API."""
    
    def __init__(self):
        self.base_url = settings.api_base_url.rstrip("/")
        self.api_key = settings.api_secret_key
        self.timeout = httpx.Timeout(30.0)
    
    def _get_headers(self) -> dict:
        """Get default headers for API requests."""
        return {
            "Content-Type": "application/json",
            "Accept": "application/json",
        }
    
    async def get_active_sources(self) -> list[dict]:
        """
        Fetch list of active job sources from the API.
        
        Returns:
            List of active job source configurations
        """
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.get(
                    f"{self.base_url}/api/job-sources",
                    headers=self._get_headers()
                )
                response.raise_for_status()
                data = response.json()
                
                if data.get("success"):
                    sources = data.get("sources", [])
                    logger.info(f"Fetched {len(sources)} active job sources")
                    return sources
                else:
                    logger.error(f"API error: {data.get('error')}")
                    return []
                    
        except httpx.HTTPError as e:
            logger.error(f"HTTP error fetching sources: {e}")
            return []
        except Exception as e:
            logger.error(f"Unexpected error fetching sources: {e}")
            return []
    
    async def import_jobs(
        self,
        fonte_id: str,
        vagas: list[dict],
        user_id: str | None = None
    ) -> dict:
        """
        Send collected jobs to the API for storage.
        
        Args:
            fonte_id: UUID of the job source
            vagas: List of job data dictionaries
            user_id: Optional user ID for AI analysis
            
        Returns:
            API response with import statistics
        """
        if not vagas:
            logger.info("No jobs to import")
            return {"success": True, "vagas_inseridas": 0, "vagas_duplicadas": 0, "erros": []}
        
        payload = {
            "api_key": self.api_key,
            "fonte_id": fonte_id,
            "vagas": vagas,
        }
        
        if user_id:
            payload["user_id"] = user_id
        
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.post(
                    f"{self.base_url}/api/import-jobs",
                    json=payload,
                    headers=self._get_headers()
                )
                response.raise_for_status()
                data = response.json()
                
                logger.info(
                    f"Import result: {data.get('vagas_inseridas', 0)} new, "
                    f"{data.get('vagas_duplicadas', 0)} duplicates"
                )
                
                if data.get("erros"):
                    for erro in data["erros"]:
                        logger.warning(f"Import error: {erro}")
                
                return data
                
        except httpx.HTTPStatusError as e:
            logger.error(f"HTTP error importing jobs: {e.response.status_code} - {e.response.text}")
            return {"success": False, "error": str(e)}
        except Exception as e:
            logger.error(f"Unexpected error importing jobs: {e}")
            return {"success": False, "error": str(e)}


    async def update_source(self, source_id: str, params: dict) -> bool:
        """Update source parameters in the database."""
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.put(
                    f"{self.base_url}/api/job-sources",
                    json={
                        "id": source_id,
                        "parametros_busca": params,
                        "api_key": self.api_key
                    },
                    headers=self._get_headers()
                )
                return response.status_code == 200
        except Exception as e:
            logger.error(f"Error updating source: {e}")
            return False


# Singleton instance
api_client = APIClient()
