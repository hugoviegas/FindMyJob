"""
Indeed.com scraper implementation.
"""
from typing import Optional
from urllib.parse import urlencode, urljoin
from scraper.base_scraper import BaseScraper
from utils.logger import logger


class IndeedScraper(BaseScraper):
    """Scraper for Indeed job listings."""
    
    async def scrape(self) -> list[dict]:
        """
        Scrape jobs from Indeed.
        
        Returns:
            List of job dictionaries
        """
        jobs = []
        keywords = self.params.get("keywords", ["software developer"])
        location = self.params.get("location", "Dublin")
        
        for keyword in keywords[:3]:  # Limit to 3 keywords per run
            try:
                keyword_jobs = await self._search_keyword(keyword, location)
                jobs.extend(keyword_jobs)
                logger.info(f"Found {len(keyword_jobs)} jobs for '{keyword}'")
            except Exception as e:
                logger.error(f"Error scraping keyword '{keyword}': {e}")
        
        # Remove duplicates by link
        seen_links = set()
        unique_jobs = []
        for job in jobs:
            if job["link_original"] not in seen_links:
                seen_links.add(job["link_original"])
                unique_jobs.append(job)
        
        logger.info(f"Total unique jobs from Indeed: {len(unique_jobs)}")
        return unique_jobs
    
    async def _search_keyword(self, keyword: str, location: str) -> list[dict]:
        """Search for a specific keyword."""
        jobs = []
        
        # Build search URL
        params = {
            "q": keyword,
            "l": location,
            "sort": "date",
            "fromage": 7,  # Last 7 days
        }
        search_url = f"{self.base_url}/jobs?" + urlencode(params)
        
        logger.info(f"Browsing Indeed via Playwright: {search_url}")
        
        # Use browser automation instead of simple HTTP request
        # Wait for the job feed container
        soup = await self.fetch_page_with_browser(search_url, wait_selector="#mosaic-provider-jobcards")
        
        if not soup:
            logger.warning("Failed to load Indeed page with browser")
            return jobs
        
        # Find job cards
        # Indeed's HTML structure changes frequently, so we try multiple selectors
        job_cards = soup.select("div.job_seen_beacon") or \
                    soup.select("div.jobsearch-ResultsList div.cardOutline") or \
                    soup.select("li.css-5lfssm")
        
        if not job_cards:
            # Try alternate structure
            job_cards = soup.select("div[data-jk]")
        
        logger.debug(f"Found {len(job_cards)} job cards")
        
        for card in job_cards[:20]:  # Limit per keyword
            try:
                job = self._parse_job_card(card)
                if job and job.get("link_original"):
                    jobs.append(job)
            except Exception as e:
                logger.debug(f"Error parsing job card: {e}")
        
        return jobs
    
    def _parse_job_card(self, card) -> Optional[dict]:
        """Parse a job card element."""
        # Title
        title_elem = card.select_one("h2.jobTitle a") or \
                     card.select_one("a.jcs-JobTitle") or \
                     card.select_one("span[title]") 
        
        if not title_elem:
            return None
        
        title = self.clean_text(title_elem.get_text())
        
        # Link
        link_elem = card.select_one("a[data-jk]") or \
                    card.select_one("h2.jobTitle a") or \
                    title_elem
        
        job_id = link_elem.get("data-jk") or link_elem.get("href", "").split("jk=")[-1].split("&")[0]
        
        if not job_id or job_id.startswith("/"):
            href = link_elem.get("href", "")
            if href:
                job_link = urljoin(self.base_url, href)
            else:
                return None
        else:
            job_link = f"{self.base_url}/viewjob?jk={job_id}"
        
        # Company
        company_elem = card.select_one("span.companyName") or \
                       card.select_one("span[data-testid='company-name']") or \
                       card.select_one("div.company_location span")
        company = self.clean_text(company_elem.get_text()) if company_elem else "Empresa não informada"
        
        # Location
        location_elem = card.select_one("div.companyLocation") or \
                        card.select_one("div[data-testid='text-location']")
        location = self.clean_text(location_elem.get_text()) if location_elem else None
        
        # Snippet/Description
        snippet_elem = card.select_one("div.job-snippet") or \
                       card.select_one("ul.css-kyg8or") or \
                       card.select_one("div.heading6")
        snippet = self.clean_text(snippet_elem.get_text()) if snippet_elem else ""
        
        # Salary (if shown)
        salary_elem = card.select_one("div.salary-snippet-container") or \
                      card.select_one("div[data-testid='attribute_snippet_testid']")
        
        salary_min, salary_max, currency = (None, None, "EUR")
        if salary_elem:
            salary_min, salary_max, currency = self.extract_salary(salary_elem.get_text())
        
        # Contract type
        tipo_contrato = "Full-time"  # Default
        metadata = card.select("div.metadata")
        for m in metadata:
            text = m.get_text().lower()
            if "part-time" in text:
                tipo_contrato = "Part-time"
            elif "contract" in text:
                tipo_contrato = "Contract"
            elif "internship" in text:
                tipo_contrato = "Internship"
        
        return {
            "titulo": title,
            "empresa": company,
            "localizacao": location,
            "tipo_contrato": tipo_contrato,
            "salario_min": salary_min,
            "salario_max": salary_max,
            "moeda": currency,
            "descricao_completa": snippet,
            "link_original": job_link,
        }
