# Sistema Full-Stack de Encomendas – Confeitaria "Laine & Fabíola Bolos"

**Autor:** Paulo Vinícius Garcia Barbosa Rodrigues  
**Disciplina:** ECOT11A – Laboratório de Engenharia de Software I (UNIFEI)

## Acesso Online e Repositório

* **Aplicação Online (Render):** https://laine-fabiola-bolos.onrender.com/
* **Repositório Oficial (GitHub):** https://github.com/pvgbr/laine-fabiola-bolos

## Sobre o Projeto

Sistema web **Full-Stack** (React + API REST Node.js/Express + Banco de Dados SQL) desenvolvido para organizar as encomendas da confeitaria artesanal **Laine & Fabíola Bolos** (Itajubá - MG).

### Principais Funcionalidades
* **Catálogo Profissional (16 produtos em 4 categorias):** *Bolos de Festa*, *Doces Finos*, *Tortas* e *Kits Festa*, com busca em tempo real e ordenação (Mais Pedidos, Menor/Maior Preço e A–Z).
* **Personalizador de Bolos:** Escolha de tamanho, massa, recheio, cobertura e observações com recálculo instantâneo de preço.
* **Regras de Negócio Validadas no Servidor:** Antecedência mínima de **3 dias úteis**, bloqueio de domingos e **limite máximo de 5 encomendas/dia** verificado direto no banco SQL.
* **Autenticação Segura:** Cadastro e login de clientes e área administrativa protegida, usando senhas com hash `scrypt` + salt e tokens JWT assinados com HMAC-SHA256.
* **Banco de Dados Relacional Dual-Engine:** 4 tabelas normalizadas (`users`, `products`, `orders`, `order_items`) com **SQLite nativo** (`node:sqlite`) por padrão e suporte automático a **PostgreSQL** via `DATABASE_URL`.
* **Painel da Confeiteira:** Agenda diária com fichas técnicas das receitas, troca rápida de status, CRUD completo do cardápio e relatórios de faturamento/vendas.
* **Integração com WhatsApp:** Geração de protocolo exclusivo (`#LF-2026-XXXX`) e link pronto com o resumo completo da encomenda.

## Credenciais de Demonstração

* **Cliente Demo:** `paulo.vinicius@unifei.edu.br` | Senha: `123456` *(ou botão de 1 clique no modal de login)*
* **Área da Confeiteira:** `admin@laineefabiola.com.br` | Senha: `confeitaria2026` *(ou botão de acesso rápido)*

## Como Executar Localmente

Certifique-se de ter o **Node.js 22.5 ou superior** instalado (necessário para o módulo nativo `node:sqlite`).

1. Acesse a pasta da aplicação:
```bash
cd confeitaria-mvp
```

2. Instale as dependências:
```bash
npm install
```

3. Inicie o sistema completo (API REST + Banco SQLite + Front-end):
```bash
npm run dev
```

4. Acesse no navegador:
* **Aplicação Web:** http://localhost:5173/
* **API Health Check:** http://localhost:3001/api/health

## Testes Automatizados e Build de Produção

Dentro da pasta `confeitaria-mvp`:

```bash
# Rodar os 24 testes automatizados (17 unitários + 7 de integração API/SQL)
npm test

# Compilar front-end (dist/) e servidor (dist-server/)
npm run build

# Rodar servidor de produção unificado (porta 3001)
npm start
```

## Principais Endpoints da API REST

* `GET /api/health` – Status da API, engine do banco ativo e contadores
* `POST /api/auth/register` / `POST /api/auth/login` – Autenticação com hash `scrypt` e JWT
* `GET /api/products` / `POST|PUT|DELETE /api/products` – Consulta e CRUD do cardápio
* `GET /api/orders/availability?date=YYYY-MM-DD` – Disponibilidade e vagas diárias no SQL
* `POST /api/orders` / `GET /api/orders/protocol/:id` – Criação e consulta por protocolo
* `GET /api/orders` / `PATCH /api/orders/:id/status` / `GET /api/stats` – Painel e relatórios admin

## Tecnologias Utilizadas

React 19 • TypeScript • Vite 8 • Tailwind CSS v4 • Node.js 24 • Express 5 • SQLite (`node:sqlite`) / PostgreSQL (`pg`) • Vitest & Supertest • Render
