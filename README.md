# Job Finder AI 🔍

Sistema inteligente de busca automatizada de vagas de emprego com análise de compatibilidade usando IA do Google Gemini, armazenamento no Supabase, e dashboard web responsivo.

![Next.js](https://img.shields.io/badge/Next.js-14+-black?style=flat&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0+-blue?style=flat&logo=typescript)
![Python](https://img.shields.io/badge/Python-3.11+-yellow?style=flat&logo=python)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-green?style=flat&logo=supabase)

## ✨ Features

- **🤖 Análise de IA**: Google Gemini analisa compatibilidade entre seu perfil e cada vaga
- **📊 Score de Match**: Pontuação de 0-100% para cada vaga baseada em suas skills
- **🔄 Coleta Automática**: Scraper Python busca vagas a cada 4 horas
- **📱 Dashboard Responsivo**: Interface moderna com Tailwind CSS + shadcn/ui
- **🔐 Autenticação Segura**: Supabase Auth com RLS (Row Level Security)
- **📈 Tracking**: Acompanhe suas candidaturas e progresso

## 🛠️ Tech Stack

### Frontend (Next.js)
- Next.js 14+ (App Router)
- TypeScript
- Tailwind CSS + shadcn/ui
- TanStack Query (React Query)
- React Hook Form + Zod

### Backend
- Next.js API Routes
- Supabase (PostgreSQL + Auth)

### Scraper
- Python 3.11+
- httpx + BeautifulSoup
- Google Generative AI (Gemini)
- APScheduler

## 📋 Pré-requisitos

- Node.js 18+
- Python 3.11+
- Contas gratuitas em:
  - [Supabase](https://supabase.com) - Banco de dados
  - [Google AI Studio](https://aistudio.google.com) - API Gemini
  - [Vercel](https://vercel.com) - Deploy (opcional)

## 🚀 Setup Rápido

### 1. Clone e instale dependências

```bash
# Clone o repositório
git clone <seu-repo>
cd FindMyJob

# Instale dependências do Next.js
npm install

# Instale dependências Python
cd python-scraper
pip install -r requirements.txt
cd ..
```

### 2. Configure o Supabase

1. Crie um projeto no [Supabase Dashboard](https://supabase.com/dashboard)

2. Vá em **SQL Editor** e execute o arquivo:
   ```
   supabase/migrations/001_initial_schema.sql
   ```

3. Execute os dados iniciais:
   ```
   supabase/seed.sql
   ```

4. Copie as credenciais de **Settings > API**:
   - Project URL
   - anon/public key
   - service_role key

### 3. Configure as variáveis de ambiente

```bash
# Copie o arquivo de exemplo
cp .env.example .env.local
```

Edite `.env.local`:
```env
NEXT_PUBLIC_SUPABASE_URL=https://seu-projeto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sua_anon_key
SUPABASE_SERVICE_ROLE_KEY=sua_service_role_key
API_SECRET_KEY=gere_uma_chave_forte_aqui
```

### 4. Configure o Python Scraper

```bash
cd python-scraper
cp .env.example .env
```

Edite `python-scraper/.env`:
```env
API_BASE_URL=http://localhost:3000
API_SECRET_KEY=mesma_chave_do_env_local
GOOGLE_GEMINI_API_KEY=sua_chave_gemini
DEFAULT_USER_ID=seu_uuid_do_supabase
```

### 5. Rode o projeto

```bash
# Terminal 1: Next.js
npm run dev

# Terminal 2: Python Scraper (opcional)
cd python-scraper
python main.py
```

Acesse: http://localhost:3000

## 📁 Estrutura do Projeto

```
FindMyJob/
├── app/                    # Next.js App Router
│   ├── (auth)/            # Páginas de autenticação
│   ├── api/               # API Routes
│   ├── vagas/             # Páginas de vagas
│   ├── candidaturas/      # Tracking de candidaturas
│   └── fontes/            # Gerenciamento de fontes
├── components/            # Componentes React
│   ├── ui/               # shadcn/ui components
│   ├── layout/           # Navbar, MobileNav
│   └── vagas/            # VagaCard, VagaFilters
├── lib/                   # Utilitários e tipos
│   ├── supabase/         # Clients Supabase
│   ├── types.ts          # TypeScript types
│   └── utils.ts          # Funções utilitárias
├── supabase/             # SQL migrations
└── python-scraper/       # Scraper Python
    ├── scraper/          # Implementações de scrapers
    ├── ai/               # Integração Gemini
    └── api/              # Cliente HTTP
```

## 🔐 Variáveis de Ambiente

### Next.js (.env.local)

| Variável | Descrição |
|----------|-----------|
| `NEXT_PUBLIC_SUPABASE_URL` | URL do projeto Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Chave pública do Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Chave de serviço (server-side only) |
| `API_SECRET_KEY` | Chave para autenticar o scraper |

### Python (.env)

| Variável | Descrição |
|----------|-----------|
| `API_BASE_URL` | URL da API Next.js |
| `API_SECRET_KEY` | Mesma chave do Next.js |
| `GOOGLE_GEMINI_API_KEY` | Chave da API Gemini |
| `DEFAULT_USER_ID` | UUID do usuário para análise |

## 🌐 Deploy

### Vercel (Frontend)

1. Conecte seu repositório ao Vercel
2. Configure as variáveis de ambiente
3. Deploy!

### Python Scraper

O scraper deve rodar em um servidor separado (VPS, máquina local, etc.):

```bash
# Usar screen/tmux para manter rodando
screen -S scraper
cd python-scraper
python main.py
# Ctrl+A, D para desanexar
```

## 📝 API Endpoints

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| GET | `/api/job-sources` | Lista fontes ativas |
| POST | `/api/import-jobs` | Importa vagas (scraper) |
| GET | `/api/vagas` | Lista vagas com filtros |
| GET | `/api/vagas/[id]` | Detalhe da vaga |
| GET/POST/PATCH | `/api/candidaturas` | CRUD de candidaturas |
| GET | `/api/stats` | Estatísticas do dashboard |

## 🤝 Contribuição

1. Fork o projeto
2. Crie sua feature branch (`git checkout -b feature/nova-feature`)
3. Commit suas mudanças (`git commit -m 'Add nova feature'`)
4. Push para a branch (`git push origin feature/nova-feature`)
5. Abra um Pull Request

## 📄 Licença

MIT License - veja o arquivo [LICENSE](LICENSE) para detalhes.

---

Feito com ❤️ para ajudar desenvolvedores a encontrar as melhores oportunidades!
