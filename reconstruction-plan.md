# Plano de Reconstrução — Customer App Front-end

Plano alinhado para reconstruir o front-end do **Customer App** integrado à nova [customer-app-api](https://github.com/hugopereira-cs/customer-app-api), seguindo as diretrizes do [GEMINI.md](./GEMINI.md) (já commitado na `main` antes do início das branches) e o fluxo de trabalho baseado em branches e Pull Requests.

---

## 1. Decisões Alinhadas

| Eixo | Decisão |
| --- | --- |
| **UI/UX e Tema** | Redesenho completo em **tema claro moderno** (dashboard estilo SaaS de alto contraste), **100% em pt-BR**, com notificações via **Sonner** e aviso amigável para *cold start* do Render Free Tier (30–50s). |
| **Navegação** | **React Router** com rotas `/login`, `/register` e `/` (dashboard protegido), **drawer/modal de detalhes** (`GET /customers/:id`) e **menu de perfil** no header (`GET /auth/me`). |
| **Sessão JWT** | `accessToken` **exclusivamente em memória**; refresh silencioso no boot via cookie `HttpOnly` (`withCredentials: true`) com **trava *single-flight*** (protegida contra `React.StrictMode` e requisições `401` concorrentes). Após cadastro, redirecionar para `/login` com toast de sucesso e e-mail pré-preenchido. |
| **RBAC e Dashboard** | Badge do papel (`USER` / `ADMIN`) no header; botão de excluir **oculto para `USER`** e com **modal de confirmação para `ADMIN`**; cards de resumo (total, ativos, inativos), busca por nome/e-mail e filtro por status. |
| **Validação e Qualidade** | **Zod** (alinhado aos contratos da API), **Sonner** (toasts), **Vitest + Testing Library** (unitários/componentes), **Cypress** (E2E com `cy.intercept`), **Biome** e **GitHub Actions CI**. |
| **Entrega e Deploy** | **3 PRs incrementais** (um por etapa) a partir de branches descritivas, com deploy direcionado à **Vercel** (`vercel.json` com rewrite SPA e configuração de integração com a API no Render). |

---

## 2. Arquitetura e Organização de Pastas

Todo o código seguirá rigorosamente `kebab-case` para nomes de arquivos, `PascalCase` para componentes React, `SCREAMING_SNAKE_CASE` para constantes, `.tsx` apenas para arquivos com JSX e `.ts` para os demais.

```text
web/
├── .env.example                     # VITE_API_URL documentada (sem segredos)
├── .github/workflows/ci.yml         # Lint, typecheck, Vitest, build e Cypress E2E
├── vercel.json                      # Rewrite SPA (/* -> /index.html)
├── cypress/
│   ├── e2e/                         # Fluxos E2E (auth, refresh, rbac, customers)
│   └── support/                     # Comandos e fixtures
└── src/
    ├── main.tsx                     # Bootstrap da aplicação
    ├── index.css                    # Tailwind CSS v4 + tokens de tema
    ├── app/
    │   ├── app.tsx                  # Providers globais (AuthProvider, Toaster do Sonner, Router)
    │   └── router.tsx               # Rotas públicas e protegidas
    ├── constants/
    │   ├── api.ts                   # API_BASE_URL, AUTH_ROUTES, COLD_START_DELAY_MS
    │   └── roles.ts                 # USER_ROLES
    ├── types/
    │   ├── api.ts                   # ApiErrorResponse, FieldErrors
    │   ├── auth.ts                  # User, UserRole, AuthResponse
    │   └── customer.ts              # Customer, CreateCustomerInput, UpdateCustomerEmailInput
    ├── schemas/
    │   ├── auth-schema.ts           # loginSchema, registerSchema (Zod)
    │   └── customer-schema.ts       # createCustomerSchema, updateCustomerEmailSchema
    ├── services/
    │   ├── api-client.ts            # Instância Axios, token em memória e single-flight refresh
    │   ├── auth-service.ts          # register, login, refresh, logout, me
    │   └── customer-service.ts      # list, getById, create, updateEmail, remove
    ├── contexts/
    │   └── auth-context.tsx         # Estado de sessão, boot silencioso, login/logout
    ├── hooks/
    │   └── use-auth.ts
    ├── utils/
    │   ├── api-error.ts             # Mapeamento de 400/401/403/404/409/429 para pt-BR
    │   └── format-date.ts           # Formatação pt-BR de timestamps
    ├── components/
    │   ├── ui/                      # Button, Input, Badge, Modal, Drawer, Spinner
    │   ├── layout/                  # AppHeader, UserMenu, ColdStartBanner, ProtectedRoute, PublicOnlyRoute
    │   └── customers/               # CustomerStats, CustomerFilters, CustomerTable, CustomerModal,
    │                                # CustomerDetailDrawer, EditEmailModal, DeleteCustomerModal
    └── pages/
        ├── login-page.tsx
        ├── register-page.tsx
        └── customers-page.tsx
```

---

## 3. Integração com a API e Segurança da Sessão

```mermaid
sequenceDiagram
    participant UI as React App (Memória)
    participant AX as Axios + Single-Flight Lock
    participant API as Customer API (/api)

    Note over UI,API: Boot da aplicação (StrictMode-safe)
    UI->>AX: bootstrapSession()
    AX->>API: POST /auth/refresh (Cookie HttpOnly)
    alt Sessão válida
        API-->>AX: 200 { accessToken, user } + novo Set-Cookie
        AX-->>UI: Salva accessToken em memória + autentica
    else Sem cookie / expirado
        API-->>AX: 401
        AX-->>UI: Redireciona para /login
    end

    Note over UI,API: Requisições concorrentes com accessToken expirado
    UI->>AX: GET /customers + GET /auth/me
    AX->>API: Bearer <expirado>
    API-->>AX: 401 Token is expired
    Note right of AX: Apenas 1 chamada POST /auth/refresh ativa
    AX->>API: POST /auth/refresh (Cookie HttpOnly)
    API-->>AX: 200 { novo accessToken, user } + novo Set-Cookie
    AX->>API: Reexecuta fila com novo Bearer
    API-->>UI: 200 OK
```

### Detalhes técnicos críticos

1. **Zero exposição do token em Storage:** o `accessToken` vive exclusivamente em memória dentro do módulo `api-client.ts` (acessado via `getAccessToken` / `setAccessToken`), prevenindo leitura por XSS.
2. **Trava *single-flight* no refresh:** uma única `Promise<AuthResponse | null>` em voo impede que:
   - a dupla montagem do `React.StrictMode` no boot dispare dois `POST /auth/refresh` simultâneos;
   - múltiplas chamadas `401` paralelas disparem rotações concorrentes que acionariam a **detecção de reuso** da API (revogando a sessão no banco).
3. **Bypass de interceptor em rotas de auth:** respostas `401` vindas de `/auth/login`, `/auth/register`, `/auth/refresh` e `/auth/logout` **não** tentam novo refresh (evitando loops infinitos).
4. **Notificações com Sonner e mapeamento de erros HTTP:**
   - `<Toaster position="top-right" richColors closeButton />` montado na raiz da aplicação (`app.tsx`), com uso direto de `toast.success`, `toast.error`, `toast.info` e `toast.warning`.
   - `400`: vincula `errors` por campo nos formulários + feedback claro.
   - `401`: distingue credenciais inválidas (`Invalid credentials`) de sessão expirada (forçando logout local, toast informativo e redirecionamento para `/login`).
   - `403`: exibe toast de permissão insuficiente e sincroniza a sessão (`GET /auth/me` / refresh) caso o papel tenha mudado no banco.
   - `409`: destaca conflito de e-mail já cadastrado.
   - `429`: exibe toast de aviso sobre limite de tentativas (*rate limit*) orientando aguardar.
5. **Resiliência ao *cold start* (Render Free Tier):** quando uma requisição inicial ultrapassa um limiar (`COLD_START_DELAY_MS = 4000`), a UI exibe um banner não intrusivo (*"Conectando ao servidor... Na primeira requisição após inatividade, isso pode levar até 50 segundos."*).

---

## 4. Deploy na Vercel e Integração com a API no Render

- **SPA Fallback (`vercel.json`):** configurar rewrite `/(.*)` → `/index.html` para que recarregar ou acessar diretamente rotas como `/login` e `/register` funcione sem erro `404`.
- **Variáveis de ambiente em produção:**
  - **Vercel (Front-end):** `VITE_API_URL=https://customer-app-api.onrender.com/api`
  - **Render (API):** `FRONTEND_URL=https://<seu-dominio>.vercel.app` *(sem barra final)* e `NODE_ENV=production` *(ativa `SameSite=None; Secure` no cookie `refreshToken` para HTTPS cross-site)*.
- **Atenção a cookies cross-site (`vercel.app` ↔ `onrender.com`):**
  - Em navegadores que bloqueiam cookies de terceiros por padrão (como Safari com ITP ou modo anônimo restrito), o navegador pode impedir o envio do cookie `refreshToken` entre domínios distintos.
  - Caso isso ocorra em produção, o `vercel.json` pode facilmente receber um rewrite de proxy `"/api/:path*"` → `"https://customer-app-api.onrender.com/api/:path*"` (com `VITE_API_URL=/api`), tornando as chamadas *same-origin* sem alterar o código React/Axios.
- **Preview Deployments:** a API valida a origem CORS a partir de `FRONTEND_URL`; portanto, testes de login/refresh em produção devem ser feitos na URL principal cadastrada no Render.

---

## 5. Plano de Entrega em 3 PRs Incrementais

> **Pré-requisito:** `GEMINI.md` já commitado na `main` antes da criação da primeira branch.

### Etapa 1 — Fundação, Configuração, Vercel e Autenticação
**Branch:** `feat/foundation-and-auth`

- Atualizar `.gitignore` (incluindo `.env`) e criar `.env.example` com `VITE_API_URL=http://localhost:3333/api`.
- Adicionar `vercel.json` com rewrite SPA já na fundação para suportar deploys desde o primeiro PR.
- Atualizar `index.html` (`lang="pt-BR"`, título adequado) e remover arquivos legados em `PascalCase` e assets não utilizados.
- Instalar `react-router`, `zod` e `sonner` (reutilizando `axios` e `react-icons` já presentes).
- Implementar constantes, tipos, schemas Zod de autenticação, `api-client.ts` (com `withCredentials: true` e trava *single-flight*), `auth-service.ts`, `api-error.ts` e `AuthContext`.
- Construir componentes base de UI (`Button`, `Input`, `Badge`, `Spinner`, `ColdStartBanner`) em tema claro moderno e configurar o `<Toaster />` do Sonner.
- Implementar roteamento (`ProtectedRoute`, `PublicOnlyRoute`), páginas `/login` e `/register` (redirecionando para `/login` com toast do Sonner e e-mail pré-preenchido) e shell autenticado com header, menu de perfil (`GET /auth/me`), badge `USER`/`ADMIN` e logout real (`POST /auth/logout`).
- Validar com `npm run lint`, `tsc --noEmit` e `npm run build` → abrir **PR #1**.

### Etapa 2 — Dashboard de Clientes, RBAC e Detalhes
**Branch:** `feat/customers-dashboard-rbac` *(a partir da Etapa 1)*

- Implementar `customer-service.ts` cobrindo `GET /customers`, `GET /customers/:id`, `POST /customers`, `PATCH /customers/:id` e `DELETE /customers/:id` + schemas Zod de cliente.
- Construir o dashboard em `/`:
  - **Cards de resumo:** total de clientes, ativos e inativos.
  - **Barra de controles:** busca em tempo real por nome/e-mail, filtro por status (`Todos`, `Ativos`, `Inativos`) e botão *Novo cliente*.
  - **Lista responsiva:** tabela limpa em desktop e cards em mobile, com skeletons de carregamento, estado de erro com retry e estados vazios.
  - **Modal de cadastro:** campos `name`, `email` e alternador de `status` (padrão `true`), com validação Zod, exibição de erros por campo e toast de confirmação via Sonner.
  - **Edição de e-mail:** modal/ação dedicada consumindo `PATCH /customers/:id` com validação Zod e toast via Sonner.
  - **Drawer/Modal de detalhes:** aciona `GET /customers/:id` ao abrir, exibindo ID, status, e-mail, `created_at` e `updated_at` formatados em pt-BR.
  - **RBAC na exclusão:** botão de excluir **renderizado apenas para `ADMIN`**, abrindo modal de confirmação antes de `DELETE /customers/:id`; tratamento defensivo para `403`.
- Validar com `npm run lint`, `tsc --noEmit` e `npm run build` → abrir **PR #2**.

### Etapa 3 — Testes Automatizados, CI e Documentação de Deploy
**Branch:** `chore/tests-ci-and-deploy` *(a partir da Etapa 2)*

- Instalar e configurar **Vitest** + `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom` e `jsdom`.
- Escrever testes unitários e de integração de componentes:
  - Schemas Zod (`auth-schema`, `customer-schema`) e `api-error`.
  - Interceptor do `api-client` (injeção de Bearer, fila *single-flight* em múltiplos `401`, logout em falha do refresh, bypass em `/auth/*`).
  - `LoginPage`, `RegisterPage` e `CustomersPage` (criação, edição, filtro, feedbacks do Sonner e diferença de renderização entre `USER` e `ADMIN`).
- Instalar e configurar **Cypress** com suíte E2E usando `cy.intercept` (rápida e determinística em CI):
  - Cadastro → redirecionamento para login com e-mail pré-preenchido e toast de sucesso.
  - Login, sessão restaurada via `/auth/refresh` ao recarregar página e renovação transparente em `401`.
  - CRUD completo de clientes, abertura de detalhes (`GET /customers/:id`) e fluxo de `DELETE` para `ADMIN` vs botão oculto para `USER`.
  - Cenários de erro (`400`, `401`, `409`, `429`).
- Configurar `.github/workflows/ci.yml` (lint, typecheck, Vitest, build e Cypress) e atualizar `package.json` e `README.md` (incluindo guia passo a passo de deploy na **Vercel** conectado à API no **Render**).
- Validar toda a suíte localmente (`lint`, `typecheck`, `test`, `build`, `test:e2e`) → abrir **PR #3**.

---

## 6. Verificação por Etapa

Em todas as etapas antes de abrir cada PR:
1. `npm run lint` (Biome sem erros).
2. `npm run typecheck` (`tsc --noEmit` sem erros).
3. `npm run build` (build de produção Vite limpo).
4. A partir da Etapa 3: `npm test` (Vitest) e `npm run test:e2e` (Cypress headless).
5. Verificação visual e funcional dos fluxos no navegador.
