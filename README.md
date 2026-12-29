# 🖥️ Customer App — Front-end

Interface web moderna em **React + TypeScript + Vite + Tailwind CSS v4** para gestão de clientes, integrada à [customer-app-api](https://github.com/hugopereira-cs/customer-app-api) com autenticação JWT em memória, renovação silenciosa via cookie `HttpOnly` e controle de acesso baseado em papéis (**RBAC**).

🌐 **Acesse a aplicação em produção:** [https://customer-app.hugopereira.dev.br/](https://customer-app.hugopereira.dev.br/)

---

## ✨ Funcionalidades

- 🔐 **Autenticação segura:** cadastro (`/register`), login (`/login`), renovação silenciosa de sessão no carregamento (`POST /auth/refresh`), consulta de perfil (`GET /auth/me`) e logout real (`POST /auth/logout`).
- 🛡️ **Controle de acesso (RBAC) e escopo por dono:** exibição do papel (`USER` / `ADMIN`) no cabeçalho e no menu de perfil; usuários `USER` gerenciam os próprios clientes cadastrados, enquanto `ADMIN` possui visão global da base e acesso exclusivo à exclusão de clientes (com modal de confirmação e tratamento defensivo de `403`).
- 📊 **Dashboard de clientes (`/`):**
  - Cards de resumo (total de clientes, ativos e inativos).
  - Busca em tempo real por nome ou e-mail e filtro por status (`Todos`, `Ativos`, `Inativos`).
  - Layout responsivo (tabela em desktop e cards em mobile), skeletons de carregamento, estados vazios e estado de erro com retry.
  - Cadastro de cliente (`POST /customers`), edição parcial completa (`PATCH /customers/:id` enviando apenas os campos alterados entre `name`, `email` e `status`), toggle rápido de status diretamente na tabela, nos cards mobile e no drawer de detalhes, e drawer lateral (`GET /customers/:id`) com datas formatadas em pt-BR.
- 🔔 **Feedback e resiliência:** notificações via **Sonner**, validação de formulários com **Zod** em pt-BR, mapeamento amigável de erros HTTP (`400`, `401`, `403`, `404`, `409`, `429`) e banner não intrusivo para *cold start* da API hospedada no Render Free Tier.

---

## 🧰 Stack Tecnológica

- ⚛️ **Core:** React 19, TypeScript, Vite 8, React Router
- 🎨 **Estilo e UI:** Tailwind CSS v4, React Icons, Sonner
- 🔌 **Dados e Validação:** Axios, Zod
- 🧪 **Qualidade e Testes:** Biome, Vitest, Testing Library, Cypress, GitHub Actions

---

## 📋 Pré-requisitos

- **Node.js 22+** e **npm**
- Instância da [customer-app-api](https://github.com/hugopereira-cs/customer-app-api) em execução (padrão local: `http://localhost:3333/api`)

---

## 🚀 Como Executar Localmente

1. Instale as dependências:

```bash
npm install
```

2. Crie o arquivo `.env` a partir do modelo `.env.example`:

```bash
cp .env.example .env
```

3. Ajuste a URL da API no `.env` se necessário:

```env
VITE_API_URL=http://localhost:3333/api
```

> ⚠️ **Importante:** o arquivo `.env` está listado no `.gitignore` e nunca deve ser versionado. Não armazene segredos em variáveis com prefixo `VITE_`, pois elas ficam expostas no navegador.

4. Inicie o servidor de desenvolvimento:

```bash
npm run dev
```

A aplicação estará disponível em `http://localhost:5173`.

---

## 🛠️ Scripts Disponíveis

| Script | Descrição |
| --- | --- |
| `npm run dev` | Inicia o servidor de desenvolvimento Vite (`http://localhost:5173`). |
| `npm run build` | Executa checagem de tipos de produção (`tsc -b`) e gera o bundle em `dist/`. |
| `npm run preview` | Serve localmente o build de produção gerado em `dist/`. |
| `npm run lint` | Executa a verificação de lint do Biome. |
| `npm run format` | Formata automaticamente os arquivos do projeto com Biome. |
| `npm run typecheck` | Executa checagem de tipos TypeScript na aplicação, testes unitários e Cypress. |
| `npm test` | Executa a suíte unitária e de integração com Vitest (`vitest run`). |
| `npm run test:watch` | Executa o Vitest em modo interativo (*watch*). |
| `npm run test:e2e` | Sobe o servidor Vite dedicado na porta `4173` e executa a suíte Cypress E2E em modo headless. |
| `npm run test:e2e:open` | Abre a interface interativa do Cypress (requer o app rodando em `http://localhost:4173`, ex.: `npx vite --port 4173` ou `npm run preview`). |

---

## 🏗️ Arquitetura e Segurança da Sessão

```text
src/
├── app/                # Composição global (AuthProvider, Toaster, Router)
├── components/
│   ├── ui/             # Componentes base acessíveis (Button, Input, Badge, Switch, Spinner, Modal, Drawer)
│   ├── layout/         # AppHeader, UserMenu, ColdStartBanner, ProtectedRoute, PublicOnlyRoute
│   └── customers/      # Stats, Filters, Table, Modals e DetailDrawer
├── constants/          # URLs da API, rotas, papéis (SCREAMING_SNAKE_CASE)
├── contexts/           # AuthProvider e instância de contexto
├── hooks/              # useAuth
├── pages/              # LoginPage, RegisterPage, CustomersPage
├── schemas/            # Schemas Zod alinhados à API
├── services/           # apiClient (Axios), authService, customerService
├── types/              # Contratos TypeScript de API, auth e customer
└── utils/              # api-error (pt-BR) e format-date (pt-BR)
```

- 🧠 **Zero token em Storage:** o `accessToken` é mantido exclusivamente em memória dentro de `src/services/api-client.ts`, evitando leitura por scripts XSS via `localStorage` ou `sessionStorage`.
- 🍪 **Cookie `HttpOnly`:** todas as requisições enviam `withCredentials: true`, permitindo que a API gerencie e rotacione o cookie `refreshToken` de forma segura.
- 🚦 **Trava *single-flight* no refresh:** apenas uma chamada `POST /auth/refresh` fica ativa por vez, evitando chamadas duplicadas causadas pelo `React.StrictMode` no boot ou por requisições `401` concorrentes (que acionariam a detecção de reuso de refresh token na API).
- 🔀 **Bypass de rotas de autenticação:** respostas `401` vindas de `/auth/login`, `/auth/register`, `/auth/refresh` e `/auth/logout` não tentam novo refresh, evitando loops infinitos.

---

## ☁️ Deploy na Vercel conectado à API no Render

### 1. 🌐 Configurar o projeto na Vercel

1. Importe este repositório na [Vercel](https://vercel.com/).
2. Configure os parâmetros de build:
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Em **Settings → Environment Variables**, adicione:

```env
VITE_API_URL=https://customer-app-api.onrender.com/api
```

4. O arquivo `vercel.json` na raiz já configura o fallback SPA para que acessos diretos e recarregamentos em `/login` ou `/register` não retornem `404`:

```json
{
	"rewrites": [
		{
			"source": "/(.*)",
			"destination": "/index.html"
		}
	]
}
```

### 2. ⚙️ Configurar a API no Render

No painel do serviço [customer-app-api](https://github.com/hugopereira-cs/customer-app-api) no [Render](https://render.com/), configure as seguintes variáveis de ambiente:

- `FRONTEND_URL=https://<seu-dominio>.vercel.app` *(exatamente a URL principal da Vercel, **sem barra final**)*
- `NODE_ENV=production` *(ativa `SameSite=None; Secure` no cookie `refreshToken` para requisições HTTPS cross-site)*

### 3. ⚠️ Atenção a Preview Deployments e Cookies Cross-Site

- **Preview Deployments:** a API valida a origem CORS com base em `FRONTEND_URL`. Portanto, valide login e renovação de sessão sempre na URL principal de produção configurada no Render.
- **Bloqueio de cookies de terceiros (Safari ITP / navegação restrita):** caso o navegador bloqueie o cookie `refreshToken` entre domínios distintos (`vercel.app` ↔ `onrender.com`), adicione uma regra de proxy no `vercel.json` **antes** do rewrite SPA e altere `VITE_API_URL=/api` na Vercel:

```json
{
	"rewrites": [
		{
			"source": "/api/:path*",
			"destination": "https://customer-app-api.onrender.com/api/:path*"
		},
		{
			"source": "/(.*)",
			"destination": "/index.html"
		}
	]
}
```

Com esse proxy, as requisições passam a ser *same-origin* sem necessidade de alterar o código React ou Axios.
