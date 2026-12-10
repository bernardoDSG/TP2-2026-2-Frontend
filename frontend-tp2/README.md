# FrontendTp2

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.1.8.

## Authentication

The Angular application provides its own login and registration forms. It sends
credentials only to the Quarkus backend; the backend authenticates with
Keycloak and keeps access/refresh tokens in HttpOnly cookies. Angular never
calls Keycloak APIs or reads/stores tokens. Public users can browse the car
catalog; management routes require the `ADMIN` role. New registrations are
assigned `CLIENTE` by the backend.

Authenticated customers can start a Pix purchase from a car's detail page. The
backend returns a Pix BR Code and the Angular app renders its QR locally. The
backend must be configured with the Nubank PJ receiver key, merchant name, and
city. Payment confirmation is manual: only an administrator can confirm after
checking the bank statement; the customer cannot mark a purchase paid. Static
Pix QR codes do not expire and cannot be revoked. Follow the backend's
[setup guide](../../TP2-2026-2-Backend/docs/COMO_EXECUTAR_PROJETO.md) before
testing a real payment. Customers can review their own order history from the
"Meus pedidos" navigation link.

Before starting Angular, provision and start Keycloak and Quarkus using the
[backend setup guide](../../TP2-2026-2-Backend/docs/COMO_EXECUTAR_PROJETO.md).
The local API and frontend defaults are `http://localhost:8080` and
`http://localhost:4200`.

The local authentication flow uses OIDC Direct Access Grant to support the
project-owned login form. This flow is less recommended for production than
Authorization Code with PKCE; production deployments must use HTTPS.

## Página de detalhes do veículo, IPVA e Financiamento

A tela de detalhes (`/carros/detalhes/:id`) e os formulários administrativos foram evoluídos mantendo a paleta oficial do **Velocity** (azul, branco e azul claro):

- **Cabeçalho e oferta**: exibe código do veículo, status de uso, disponibilidade, marca/modelo, versão, preço promocional (`de / por` com badge de desconto) e ações (`Pagar com Pix`, `Baixar imagem` e ações administrativas).
- **Ficha técnica**: grid responsivo com ícones exibindo câmbio, ano fabricação/modelo, quilometragem, cor, portas, categoria, combustível e consumo médio (`km/L`).
- **Opcionais**: lista em 3 colunas carregada de `/api/opcionais` e vinculada ao carro.
- **Simulador de Financiamento**: alterna entre **Tabela Price** (parcela fixa) e **SAC** (parcelas decrescentes), com atalhos de entrada (`20%`, `30%`, `50%`), prazos (`12x` a `60x`) e taxa mensal editável, consultando `/api/carros/{id}/simulacao-financiamento`.
- **IPVA e Custo Mensal**: seletor de estado (`/api/ipva/estados`) e uso médio mensal (`km/mês`), exibindo IPVA anual (ou badge de isenção), opções à vista (`-10%`), `3x`/`10x`, licenciamento, seguro estimado, combustível e custo mensal total (`/api/carros/{id}/custos`).
- **Garantia, + Informações e Veículos similares**: exibe garantia, descrição completa e até 4 sugestões clicáveis (`/api/carros/{id}/similares`) com recarregamento reativo da rota.
- **Navegação e administração**: o menu lateral (`EntityMenu`) oferece o link **Início** (e o logo **VELOCITY**) para retornar à página inicial de introdução (`/`). Os formulários de **Carros** (`/carros/cadastro`, `/carros/editar/:id`) e **Estados** (`/enderecos/estados/...`) permitem gerenciar ficha técnica, opcionais e parâmetros de IPVA.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
