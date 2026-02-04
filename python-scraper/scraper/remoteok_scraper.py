"""
RemoteOK.com API scraper implementation.
"""
from typing import Optional
from scraper.base_scraper import BaseScraper
from utils.logger import logger


class RemoteOKScraper(BaseScraper):
    """Scraper for RemoteOK job listings via their JSON API."""
    
    async def scrape(self) -> list[dict]:
        """
        Scrape jobs from Remote OK.
        
        Returns:
            List of job dictionaries
        """
        jobs = []
        api_url = "https://remoteok.com/api"
        
        logger.info(f"Fetching RemoteOK API: {api_url}")
        
        try:
            import httpx
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                # RemoteOK requires a user-agent
                response = await client.get(api_url, headers=self.headers)
                response.raise_for_status()
                raw_jobs = response.json()
                
                # First element is legal notice, skip it
                if isinstance(raw_jobs, list) and len(raw_jobs) > 1:
                    for raw_job in raw_jobs[1:]:
                        try:
                            job = self._parse_api_job(raw_job)
                            if job:
                                jobs.append(job)
                        except Exception as e:
                            logger.debug(f"Error parsing RemoteOK job: {e}")
                            
        except Exception as e:
            logger.error(f"Error fetching RemoteOK API: {e}")
            
        logger.info(f"Total jobs from RemoteOK: {len(jobs)}")
        return jobs
    
    def _parse_api_job(self, data: dict) -> Optional[dict]:
        """Parse a job from RemoteOK API response."""
        if not data.get("position"):
            return None
            
        return {
            "titulo": data.get("position"),
            "empresa": data.get("company", "Remote Company"),
            "localizacao": "Remote",
            "tipo_contrato": "Full-time", # API doesn't always specify
            "salario_min": None,
            "salario_max": None,
            "moeda": "USD",
            "descricao_completa": data.get("description", ""),
            "link_original": data.get("url"),
            "skills_requeridos": data.get("tags", []),
        }
