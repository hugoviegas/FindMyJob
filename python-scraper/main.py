"""
Job Finder AI - Python Scraper
Main entry point with scheduler.
"""
import asyncio
from datetime import datetime
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.interval import IntervalTrigger

from config import settings
from utils.logger import logger
from api.client import api_client
from ai.gemini_analyzer import gemini_analyzer
from scraper.indeed_scraper import IndeedScraper
from scraper.remoteok_scraper import RemoteOKScraper

# Map source names to scraper classes
SCRAPER_MAP = {
    "indeed": IndeedScraper,
    "remote ok": RemoteOKScraper,
    "remoteok": RemoteOKScraper,
    "irishjobs": IndeedScraper, # Similar structure often works or placeholder
}


def get_scraper_for_source(source: dict):
    """
    Get the appropriate scraper instance for a source.
    """
    source_name = source.get("nome", "").lower()
    url_base = source.get("url_base", "").lower()
    
    # Try to match by name or URL
    for key, scraper_class in SCRAPER_MAP.items():
        if key in source_name or key in url_base:
            return scraper_class(source)
    
    logger.warning(f"No scraper found for source: {source_name} ({url_base})")
    return None


async def process_job_with_ai(job: dict) -> dict:
    """
    Enrich job data with AI analysis.
    
    Args:
        job: Raw job data dictionary
        
    Returns:
        Enriched job data with AI analysis
    """
    try:
        # Get AI summary
        if job.get("descricao_completa"):
            job["descricao_resumida"] = await gemini_analyzer.summarize_job(
                job["descricao_completa"]
            )
        
        # Extract skills if not already present
        if not job.get("skills_requeridos") and job.get("descricao_completa"):
            job["skills_requeridos"] = await gemini_analyzer.extract_skills(
                job["descricao_completa"]
            )
        
        # Get compatibility analysis
        analysis = await gemini_analyzer.analyze_job(job)
        
        job["score_compatibilidade"] = analysis.get("score_compatibilidade")
        job["explicacao_score"] = analysis.get("explicacao_score")
        job["skills_match"] = analysis.get("skills_match", [])
        job["skills_faltantes"] = analysis.get("skills_faltantes", [])
        
        return job
        
    except Exception as e:
        logger.error(f"Error processing job with AI: {e}")
        return job


async def run_scraper():
    """
    Main scraper execution function.
    Fetches sources, scrapes jobs, enriches with AI, and imports to API.
    """
    start_time = datetime.now()
    logger.info("=" * 50)
    logger.info(f"Starting job scraper at {start_time.isoformat()}")
    logger.info("=" * 50)
    
    try:
        # 1. Get active sources from API
        sources = await api_client.get_active_sources()
        
        if not sources:
            logger.warning("No active sources found. Please configure sources in the database.")
            return
        
        logger.info(f"Found {len(sources)} active sources")
        
        # 2. Process each source
        total_jobs = 0
        total_imported = 0
        
        for source in sources:
            source_name = source.get("nome", "Unknown")
            logger.info(f"\n--- Processing source: {source_name} ---")
            
            # Get scraper for this source
            scraper = get_scraper_for_source(source)
            
            if not scraper:
                continue
            
            # Scrape jobs
            try:
                jobs = await scraper.scrape()
                logger.info(f"Scraped {len(jobs)} jobs from {source_name}")
                total_jobs += len(jobs)
                
            except Exception as e:
                logger.error(f"Failed to scrape {source_name}: {e}")
                continue
            
            # 3. Enrich jobs with AI (limit to avoid rate limits)
            enriched_jobs = []
            for i, job in enumerate(jobs[:10]):  # Limit AI processing
                logger.debug(f"Processing job {i+1}/{min(len(jobs), 10)}: {job.get('titulo', 'N/A')}")
                enriched_job = await process_job_with_ai(job)
                enriched_jobs.append(enriched_job)
                
                # Small delay to avoid rate limits
                await asyncio.sleep(0.5)
            
            # Add remaining jobs without AI enrichment
            enriched_jobs.extend(jobs[10:])
            
            # 4. Import to API
            result = await api_client.import_jobs(
                fonte_id=source["id"],
                vagas=enriched_jobs,
                user_id=settings.default_user_id
            )
            
            if result.get("success"):
                imported = result.get("vagas_inseridas", 0)
                total_imported += imported
                logger.info(f"Imported {imported} new jobs from {source_name}")
        
        # Summary
        duration = (datetime.now() - start_time).total_seconds()
        logger.info("\n" + "=" * 50)
        logger.info("SCRAPER SUMMARY")
        logger.info(f"  Duration: {duration:.1f} seconds")
        logger.info(f"  Total scraped: {total_jobs} jobs")
        logger.info(f"  Total imported: {total_imported} jobs")
        logger.info("=" * 50 + "\n")
        
    except Exception as e:
        logger.error(f"Fatal error in scraper: {e}")
        raise


async def main():
    """Main entry point with scheduler."""
    logger.info("Job Finder AI - Python Scraper")
    logger.info(f"API URL: {settings.api_base_url}")
    logger.info(f"Interval: {settings.scraper_interval_hours} hours")
    logger.info("-" * 50)
    
    # Run immediately on start
    await run_scraper()
    
    # Set up scheduler for recurring runs
    scheduler = AsyncIOScheduler()
    
    scheduler.add_job(
        run_scraper,
        trigger=IntervalTrigger(hours=settings.scraper_interval_hours),
        id="job_scraper",
        name="Job Scraper",
        replace_existing=True,
    )
    
    scheduler.start()
    logger.info(f"Scheduler started. Next run in {settings.scraper_interval_hours} hours.")
    
    # Keep running
    try:
        while True:
            await asyncio.sleep(3600)  # Sleep 1 hour
    except (KeyboardInterrupt, SystemExit):
        logger.info("Shutting down scheduler...")
        scheduler.shutdown()


if __name__ == "__main__":
    asyncio.run(main())
