"""
Base scraper class.
All site-specific scrapers should inherit from this.
"""
from abc import ABC, abstractmethod
from typing import Optional
import httpx
from bs4 import BeautifulSoup
from utils.logger import logger


class BaseScraper(ABC):
    """Abstract base class for job scrapers."""
    
    def __init__(self, source_config: dict):
        """
        Initialize scraper with source configuration.
        
        Args:
            source_config: Dictionary with source settings from DB
        """
        self.source_id = source_config.get("id")
        self.source_name = source_config.get("nome", "Unknown")
        self.base_url = source_config.get("url_base", "")
        self.params = source_config.get("parametros_busca", {})
        
        # HTTP settings
        self.headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.5",
        }
        self.timeout = httpx.Timeout(30.0)
    
    @abstractmethod
    async def scrape(self) -> list[dict]:
        """
        Scrape jobs from the source.
        
        Returns:
            List of job dictionaries
        """
        pass
    
    async def fetch_page(self, url: str) -> Optional[BeautifulSoup]:
        """
        Fetch a page and return parsed BeautifulSoup object.
        Uses HTTPX by default, but can be overridden.
        """
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.get(url, headers=self.headers, follow_redirects=True)
                response.raise_for_status()
                return BeautifulSoup(response.text, "lxml")
        except Exception as e:
            logger.error(f"Error fetching {url}: {e}")
            return None

    async def fetch_page_with_browser(self, url: str, wait_selector: str = None) -> Optional[BeautifulSoup]:
        """
        Fetch a page using Playwright execution for dynamic content.
        
        Args:
            url: URL to fetch
            wait_selector: CSS selector to wait for before returning
            
        Returns:
            BeautifulSoup object or None
        """
        from playwright.async_api import async_playwright
        
        try:
            async with async_playwright() as p:
                # Launch browser (headless by default)
                browser = await p.chromium.launch(headless=True)
                
                # New context with user agent to match regular browser
                context = await browser.new_context(
                    user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
                    viewport={"width": 1280, "height": 720}
                )
                
                page = await context.new_page()
                
                # Navigate to the page
                logger.debug(f"Browsing: {url}")
                await page.goto(url, timeout=60000)
                
                # Wait for specific content or just a bit
                if wait_selector:
                    try:
                        # Wait for selector with short timeout
                        await page.wait_for_selector(wait_selector, timeout=15000)
                    except Exception as e:
                        logger.warning(f"Timeout/Error waiting for selector {wait_selector}: {e}")
                        # Continue anyway to get whatever content loaded
                else:
                    await page.wait_for_load_state("networkidle")
                
                # Get content
                content = await page.content()
                await browser.close()
                
                return BeautifulSoup(content, "lxml")
                
        except Exception as e:
            logger.error(f"Browser error fetching {url}: {e}")
            return None
    
    def clean_text(self, text: Optional[str]) -> str:
        """Clean and normalize text content."""
        if not text:
            return ""
        # Remove extra whitespace
        import re
        text = re.sub(r'\s+', ' ', text)
        return text.strip()
    
    def extract_salary(self, text: str) -> tuple[Optional[float], Optional[float], str]:
        """
        Extract salary range from text.
        
        Args:
            text: Text potentially containing salary info
            
        Returns:
            Tuple of (min, max, currency)
        """
        import re
        
        # Common patterns for EUR salaries
        patterns = [
            # €50,000 - €70,000
            r'€\s*([\d,]+)\s*[-–]\s*€?\s*([\d,]+)',
            # 50k - 70k EUR
            r'(\d+)k?\s*[-–]\s*(\d+)k?\s*(?:EUR|€)',
            # 50,000 to 70,000
            r'([\d,]+)\s*(?:to|and)\s*([\d,]+)',
        ]
        
        for pattern in patterns:
            match = re.search(pattern, text, re.IGNORECASE)
            if match:
                try:
                    min_val = float(match.group(1).replace(',', ''))
                    max_val = float(match.group(2).replace(',', ''))
                    
                    # Handle k notation
                    if min_val < 1000:
                        min_val *= 1000
                    if max_val < 1000:
                        max_val *= 1000
                    
                    return (min_val, max_val, "EUR")
                except (ValueError, IndexError):
                    pass
        
        return (None, None, "EUR")
