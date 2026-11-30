# Sistema de Encomendas – Confeitaria Artesanal "Laine & Fabíola Bolos"

**Autor:** Paulo Vinícius Garcia Barbosa Rodrigues  
**Disciplina:** ECOT11A – Laboratório de Engenharia de Software I (UNIFEI)

## Acesso Online (Deploy)

* **Site em Produção (Render):** `[INSERIR_LINK_DO_RENDER_AQUI]`

## Sobre o Projeto

Sistema web completo desenvolvido para automatizar e organizar as encomendas da confeitaria artesanal **Laine & Fabíola Bolos** (Itajubá - MG).

### Principais Funcionalidades
* **Para o Cliente:**
  * Catálogo dividido por categorias (*Bolos de Festa*, *Doces Finos* e *Tortas*) com busca em tempo real.
  * Personalizador de bolos (tamanho, massa, recheio, cobertura e observações) com atualização instantânea do preço.
  * Agendamento inteligente com regra automática de **3 dias úteis de antecedência** e **limite máximo de 5 encomendas por dia**.
  * Confirmação com número de protocolo e envio da mensagem formatada direto para o **WhatsApp**.
  * Criação de conta, login, edição de perfil e acompanhamento de pedidos por protocolo.
* **Para a Confeiteira (Área Administrativa):**
  * Agenda diária de produção organizada por data e turno, com fichas de preparo da receita e troca de status em 1 clique.
  * Gestão completa do cardápio (adicionar, editar e excluir produtos).
  * Aba de relatórios com faturamento acumulado, ticket médio, distribuição por status e ranking de itens mais pedidos.

## Credenciais de Demonstração

Para testar rapidamente sem precisar criar uma conta do zero:
* **Cliente Demo:** `paulo.vinicius@unifei.edu.br` | Senha: `123456` *(ou use o botão de entrada em 1 clique no modal de login)*
* **Área da Confeiteira:** `admin@laineefabiola.com.br` | Senha: `confeitaria2026` *(ou use o botão de acesso rápido)*

## Como Executar Localmente

Certifique-se de ter o **Node.js** instalado (versão 18 ou superior).

1. Acesse a pasta da aplicação:
```bash
cd confeitaria-mvp
```

2. Instale as dependências:
```bash
npm install
```

3. Execute o servidor de desenvolvimento:
```bash
npm run dev
```

4. Abra no navegador o link exibido no terminal (geralmente `http://localhost:5173/`).

## Testes Automatizados e Build

Dentro da pasta `confeitaria-mvp`:

```bash
# Executar os 17 testes automatizados (Vitest)
npm test

# Gerar a versão otimizada de produção
npm run build
```

## Tecnologias Utilizadas

React 19 • TypeScript • Vite 8 • Tailwind CSS v4 • Lucide React • Vitest • Render (Static Site)
