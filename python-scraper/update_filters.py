"""
Script to update search filters and add more generic keywords.
"""
import asyncio
from api.client import api_client
from utils.logger import logger

async def update_filters():
    logger.info("Updating search filters...")
    
    sources = await api_client.get_active_sources()
    
    # Generic keywords to expand search
    expanded_keywords = [
        "developer", 
        "software engineer", 
        "full stack", 
        "react", 
        "python", 
        "javascript", 
        "junior", 
        "estágio",
        "programador"
    ]
    
    for source in sources:
        name = source.get("nome", "")
        params = source.get("parametros_busca", {})
        
        if "indeed" in name.lower() or "irishjobs" in name.lower():
            # Add expanded keywords to Indeed/IrishJobs
            current_keywords = params.get("keywords", [])
            new_keywords = list(set(current_keywords + expanded_keywords))
            params["keywords"] = new_keywords
            # Also ensure location is broad
            params["location"] = "Ireland" 
            
            success = await api_client.update_source(source["id"], params)
            if success:
                logger.info(f"Successfully updated {name} filters")
            else:
                logger.error(f"Failed to update {name}")

        elif "remote ok" in name.lower():
            # Update Remote OK tags
            params["tags"] = ["dev", "javascript", "react", "python", "node", "junior"]
            success = await api_client.update_source(source["id"], params)
            if success:
                logger.info(f"Successfully updated RemoteOK tags")
                
    logger.info("Filter update complete.")

if __name__ == "__main__":
    asyncio.run(update_filters())
