# Customer App - Front-end

## Context
Front-end da aplicação customer-app, que faz CRUD de clientes. Utiliza a API: https://github.com/hugopereira-cs/customer-app-api

## Technologies
- React
- Vite
- TailwindCSS
- TypeScript
- Axios (Requisições HTTP)
- Zod (Validações)
- Biome (Formatação / Linter)
- npm (Gerenciador de pacotes)
- Vitest (Testes Unitários)
- Cypress (Testes E2E)
- Sonner (Notificações)

## Code Guideline

- Constantes sempre em caixa alta, e no padrão `SCREAMING_SNAKE_CASE`
- Nomes de arquivos utilizar padrão `kebab-case`
- Componentes React utilizar `PascalCase`
- Utilizar extensão `.tsx` para arquivos que contenham JSX e `.ts` para os demais arquivos TypeScript
- Estrutura simples, organizada e baseada em componentes reutilizáveis
- Separar a composição da aplicação, páginas, componentes e estilos globais
- Evitar complexidade desnecessária e dependências que não sejam essenciais
- Preferir props tipadas e componentes funcionais
- Manter a interface acessível, semântica e responsiva

## Guardrails

- Sempre use **npm** como gerenciador de pacotes
- Sempre utilize **TypeScript** no código da aplicação
- Sempre utilize **Vite** para executar e gerar o build do frontend
- Sempre utilize **Tailwind CSS** para a estilização dos componentes
- Não deixar chaves, senhas, tokens ou configurações sensíveis hardcoded; utilizar um arquivo `.env` quando necessário
- Assim que criar o `.env`, adicione-o ao `.gitignore`
- Variáveis de ambiente expostas ao frontend devem utilizar o prefixo `VITE_`
- Não utilizar valores sensíveis em variáveis `VITE_`, pois elas ficam disponíveis no navegador
- O projeto deve iniciar localmente com os scripts definidos no `package.json`
- A aplicação deve estar preparada para consumir a API backend pela variável `VITE_API_URL`
