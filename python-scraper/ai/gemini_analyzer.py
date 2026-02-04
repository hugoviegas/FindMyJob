"""
Google Gemini AI integration for job analysis.
"""
import google.generativeai as genai
import json
import re
from typing import Optional
from config import settings
from utils.logger import logger


class GeminiAnalyzer:
    """Analyzer using Google Gemini for job compatibility scoring."""
    
    def __init__(self):
        genai.configure(api_key=settings.google_gemini_api_key)
        self.models_to_try = [
            "gemini-2.0-flash", 
            "gemini-2.0-flash-lite",
            "gemini-1.5-flash",
            "gemini-1.5-pro",
        ]
        self.current_model_index = 0
        self.model = genai.GenerativeModel(self.models_to_try[0])
        self.user_skills = settings.user_skills
        self.user_experience = settings.user_experience_years
        self.user_location = settings.user_location

    def _get_model(self):
        """Returns the current model, updating if needed on failure."""
        return self.model

    async def _generate_content_with_fallback(self, prompt: str):
        """Generate content trying multiple models if one fails."""
        for _ in range(len(self.models_to_try)):
            try:
                model = self._get_model()
                response = await model.generate_content_async(prompt)
                return response
            except Exception as e:
                error_str = str(e).lower()
                if "404" in error_str or "not found" in error_str or "unsupported" in error_str:
                    # Switch to next model
                    self.current_model_index = (self.current_model_index + 1) % len(self.models_to_try)
                    next_model_name = self.models_to_try[self.current_model_index]
                    logger.warning(f"Model failed, switching to {next_model_name}: {e}")
                    self.model = genai.GenerativeModel(next_model_name)
                else:
                    # Reraise other errors
                    raise e
        return None
    
    async def analyze_job(self, job_data: dict) -> dict:
        """
        Analyze a job posting and calculate compatibility score.
        """
        try:
            prompt = self._build_analysis_prompt(job_data)
            response = await self._generate_content_with_fallback(prompt)
            
            if not response or not response.text:
                logger.warning("Empty response from Gemini")
                return self._default_analysis()
            
            # Parse JSON from response
            analysis = self._parse_response(response.text)
            return analysis
            
        except Exception as e:
            logger.error(f"Error analyzing job with Gemini: {e}")
            return self._default_analysis()
    
    async def summarize_job(self, description: str) -> str:
        """
        Create a concise summary of a job description.
        
        Args:
            description: Full job description text
            
        Returns:
            Summarized description in Portuguese
        """
        if not description or len(description) < 50:
            return description or ""
        
        try:
            prompt = f"""
Resuma esta descrição de vaga em 2-3 frases em português brasileiro. 
Foque nos requisitos principais e benefícios.

Descrição:
{description[:3000]}

Resumo:
"""
            response = await self._generate_content_with_fallback(prompt)
            return response.text.strip() if response and response.text else description[:500]
            
        except Exception as e:
            logger.error(f"Error summarizing job: {e}")
            return description[:500] if description else ""
    
    async def extract_skills(self, description: str) -> list[str]:
        """
        Extract technical skills from a job description.
        
        Args:
            description: Job description text
            
        Returns:
            List of extracted skills
        """
        if not description:
            return []
        
        try:
            prompt = f"""
Extraia as skills técnicas desta descrição de vaga.
Retorne APENAS um array JSON de strings com os nomes das skills.
Exemplo: ["JavaScript", "React", "Node.js", "SQL"]

Descrição:
{description[:3000]}

Skills (JSON array):
"""
            response = await self._generate_content_with_fallback(prompt)
            
            if not response or not response.text:
                return []
            
            # Try to parse as JSON array
            text = response.text.strip()
            # Find JSON array in response
            match = re.search(r'\[.*?\]', text, re.DOTALL)
            if match:
                skills = json.loads(match.group())
                return [s.strip() for s in skills if isinstance(s, str)]
            
            return []
            
        except Exception as e:
            logger.error(f"Error extracting skills: {e}")
            return []
    
    def _build_analysis_prompt(self, job_data: dict) -> str:
        """Build the prompt for job analysis."""
        return f"""
Você é um especialista em recrutamento de TI. Analise a compatibilidade entre este candidato e a vaga.

PERFIL DO CANDIDATO:
- Skills: {', '.join(self.user_skills)}
- Anos de experiência: {self.user_experience}
- Localização: {self.user_location}

VAGA:
- Título: {job_data.get('titulo', 'N/A')}
- Empresa: {job_data.get('empresa', 'N/A')}
- Localização: {job_data.get('localizacao', 'N/A')}
- Tipo: {job_data.get('tipo_contrato', 'N/A')}
- Descrição: {job_data.get('descricao', 'N/A')[:2000]}

Retorne APENAS um JSON válido (sem markdown, sem explicações) no seguinte formato:
{{
    "score_compatibilidade": <número de 0 a 100>,
    "explicacao_score": "<explicação curta em português>",
    "skills_match": ["skill1", "skill2"],
    "skills_faltantes": ["skill1", "skill2"],
    "recomendacao": "<recomendação curta para o candidato>"
}}
"""
    
    def _parse_response(self, text: str) -> dict:
        """Parse Gemini response to extract analysis."""
        try:
            # Clean up the text
            text = text.strip()
            
            # Try to find JSON in the response
            # Remove markdown code blocks if present
            text = re.sub(r'```json\s*', '', text)
            text = re.sub(r'```\s*', '', text)
            
            # Find JSON object
            match = re.search(r'\{.*\}', text, re.DOTALL)
            if match:
                data = json.loads(match.group())
                
                return {
                    "score_compatibilidade": min(100, max(0, int(data.get("score_compatibilidade", 50)))),
                    "explicacao_score": str(data.get("explicacao_score", ""))[:500],
                    "skills_match": data.get("skills_match", [])[:20],
                    "skills_faltantes": data.get("skills_faltantes", [])[:10],
                    "recomendacao": str(data.get("recomendacao", ""))[:500],
                }
            
            return self._default_analysis()
            
        except json.JSONDecodeError as e:
            logger.warning(f"Failed to parse Gemini response as JSON: {e}")
            return self._default_analysis()
    
    def _default_analysis(self) -> dict:
        """Return default analysis when parsing fails."""
        return {
            "score_compatibilidade": 50,
            "explicacao_score": "Análise automática não disponível.",
            "skills_match": [],
            "skills_faltantes": [],
            "recomendacao": "",
        }


# Singleton instance
gemini_analyzer = GeminiAnalyzer()
