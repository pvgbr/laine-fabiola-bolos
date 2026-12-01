import express, { type Request, type Response, type NextFunction } from 'express';
import cors from 'cors';
import type { DatabaseAdapter } from './db.js';
import { hashPassword, verifyPassword, signToken, verifyToken, type AuthTokenPayload } from './security.js';
import { validarRegraDataServidor, gerarNumeroProtocolo } from './rules.js';
import { DEFAULT_CUSTOM_OPTIONS } from './seedData.js';

interface DbUserRow {
  id: string;
  nome: string;
  email: string;
  telefone: string;
  endereco: string;
  senha_hash: string;
  role: 'cliente' | 'admin';
  created_at: string;
}

interface DbProductRow {
  id: string;
  nome: string;
  categoria: string;
  descricao: string;
  preco_base: number | string;
  imagem: string;
  personalizavel: number | boolean;
  destaque: number | boolean;
  opcoes_json: string | null;
}

interface DbOrderRow {
  id: string;
  user_id: string | null;
  data_criacao: string;
  data_entrega: string;
  turno: string;
  cliente_nome: string;
  cliente_telefone: string;
  cliente_email: string;
  cliente_endereco: string;
  retirada_na_loja: number | boolean;
  valor_total: number | string;
  status: string;
  consentimento_lgpd: number | boolean;
  created_at: string;
}

interface DbOrderItemRow {
  id: string;
  order_id: string;
  product_id: string;
  produto_nome: string;
  produto_categoria: string;
  produto_imagem: string;
  quantidade: number | string;
  preco_unitario: number | string;
  personalizacao_json: string | null;
}

const VALID_STATUSES = [
  'Recebido',
  'Em produção',
  'Pronto para retirada',
  'Entregue',
  'Cancelado',
] as const;

const VALID_CATEGORIES = ['Bolos de Festa', 'Doces Finos', 'Tortas', 'Kits Festa'] as const;

function mapProductRow(row: DbProductRow) {
  const opcoes = row.opcoes_json ? JSON.parse(row.opcoes_json) : {};
  const personalizavel = Boolean(Number(row.personalizavel));
  return {
    id: row.id,
    nome: row.nome,
    categoria: row.categoria,
    descricao: row.descricao,
    precoBase: Number(row.preco_base),
    imagem: row.imagem,
    personalizavel,
    destaque: Boolean(Number(row.destaque)),
    ...(personalizavel
      ? {
          massas: opcoes.massas?.length ? opcoes.massas : DEFAULT_CUSTOM_OPTIONS.massas,
          recheios: opcoes.recheios?.length ? opcoes.recheios : DEFAULT_CUSTOM_OPTIONS.recheios,
          coberturas: opcoes.coberturas?.length ? opcoes.coberturas : DEFAULT_CUSTOM_OPTIONS.coberturas,
          tamanhos: opcoes.tamanhos?.length ? opcoes.tamanhos : DEFAULT_CUSTOM_OPTIONS.tamanhos,
        }
      : {}),
  };
}

async function hydrateOrders(db: DatabaseAdapter, orderRows: DbOrderRow[]) {
  if (orderRows.length === 0) return [];

  const result = [];
  for (const row of orderRows) {
    const itemRows = await db.query<DbOrderItemRow>(
      'SELECT * FROM order_items WHERE order_id = ?',
      [row.id]
    );

    const itens = itemRows.map((item) => ({
      id: item.id,
      produto: {
        id: item.product_id,
        nome: item.produto_nome,
        categoria: item.produto_categoria,
        descricao: '',
        precoBase: Number(item.preco_unitario),
        imagem: item.produto_imagem,
        personalizavel: Boolean(item.personalizacao_json),
      },
      personalizacao: item.personalizacao_json ? JSON.parse(item.personalizacao_json) : undefined,
      precoUnitario: Number(item.preco_unitario),
      quantidade: Number(item.quantidade),
    }));

    result.push({
      id: row.id,
      dataCriacao: row.data_criacao,
      dataEntrega: row.data_entrega,
      turno: row.turno,
      cliente: {
        nome: row.cliente_nome,
        telefone: row.cliente_telefone,
        email: row.cliente_email,
        endereco: row.cliente_endereco,
        retiradaNaLoja: Boolean(Number(row.retirada_na_loja)),
      },
      itens,
      valorTotal: Number(row.valor_total),
      status: row.status,
      consentimentoLGPD: Boolean(Number(row.consentimento_lgpd)),
    });
  }
  return result;
}

function getBearerUser(req: Request): AuthTokenPayload | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return verifyToken(token);
}

export function createApp(db: DatabaseAdapter) {
  const app = express();
  app.use(cors());
  app.use(express.json());

  const requireAuth = (req: Request, res: Response, next: NextFunction) => {
    const user = getBearerUser(req);
    if (!user) {
      res.status(401).json({ erro: 'Sessão expirada ou não autenticada.' });
      return;
    }
    (req as Request & { authUser?: AuthTokenPayload }).authUser = user;
    next();
  };

  const requireAdmin = (req: Request, res: Response, next: NextFunction) => {
    const user = getBearerUser(req);
    if (!user) {
      res.status(401).json({ erro: 'Autenticação administrativa necessária.' });
      return;
    }
    if (user.role !== 'admin') {
      res.status(403).json({ erro: 'Acesso restrito às responsáveis da confeitaria.' });
      return;
    }
    (req as Request & { authUser?: AuthTokenPayload }).authUser = user;
    next();
  };

  // 1. Health Check
  app.get('/api/health', async (_req, res) => {
    const prodCount = await db.get<{ total: number | string }>('SELECT COUNT(*) AS total FROM products');
    const orderCount = await db.get<{ total: number | string }>('SELECT COUNT(*) AS total FROM orders');
    res.json({
      status: 'ok',
      database: db.engine,
      productsCount: Number(prodCount?.total || 0),
      ordersCount: Number(orderCount?.total || 0),
    });
  });

  // 2. Autenticação e Perfil
  app.post('/api/auth/register', async (req, res) => {
    const { nome, email, telefone, endereco, senha } = req.body || {};

    if (!nome || String(nome).trim().length < 2) {
      res.status(400).json({ erro: 'Informe seu nome completo.' });
      return;
    }
    if (!telefone || String(telefone).replace(/\D/g, '').length < 8) {
      res.status(400).json({ erro: 'Informe um telefone ou WhatsApp válido.' });
      return;
    }
    if (!email || !String(email).includes('@')) {
      res.status(400).json({ erro: 'Informe um e-mail válido.' });
      return;
    }
    if (!senha || String(senha).length < 4) {
      res.status(400).json({ erro: 'A senha deve ter pelo menos 4 caracteres.' });
      return;
    }

    const emailNormalized = String(email).trim().toLowerCase();
    const existing = await db.get<DbUserRow>('SELECT id FROM users WHERE LOWER(email) = ?', [emailNormalized]);
    if (existing) {
      res.status(409).json({ erro: 'Já existe uma conta cadastrada com este e-mail.' });
      return;
    }

    const userId = `user-${Date.now()}`;
    const cleanNome = String(nome).trim();
    const cleanTelefone = String(telefone).trim();
    const cleanEndereco = String(endereco || '').trim() || 'Itajubá - MG';
    const senhaHash = hashPassword(String(senha));

    await db.run(
      'INSERT INTO users (id, nome, email, telefone, endereco, senha_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [userId, cleanNome, emailNormalized, cleanTelefone, cleanEndereco, senhaHash, 'cliente', new Date().toISOString()]
    );

    const token = signToken({ userId, email: emailNormalized, role: 'cliente' });
    res.status(201).json({
      token,
      user: {
        id: userId,
        nome: cleanNome,
        email: emailNormalized,
        telefone: cleanTelefone,
        endereco: cleanEndereco,
        role: 'cliente',
        autenticado: true,
      },
    });
  });

  app.post('/api/auth/login', async (req, res) => {
    const { email, senha, expectedRole } = req.body || {};
    if (!email || !senha) {
      res.status(400).json({ erro: 'Informe e-mail e senha.' });
      return;
    }

    const emailNormalized = String(email).trim().toLowerCase();
    const userRow = await db.get<DbUserRow>('SELECT * FROM users WHERE LOWER(email) = ?', [emailNormalized]);

    if (!userRow || !verifyPassword(String(senha), userRow.senha_hash)) {
      res.status(401).json({ erro: 'E-mail ou senha incorretos.' });
      return;
    }

    if (expectedRole && userRow.role !== expectedRole) {
      res.status(403).json({ erro: 'Esta conta não possui permissão para esta área.' });
      return;
    }

    const token = signToken({ userId: userRow.id, email: userRow.email, role: userRow.role });
    res.json({
      token,
      user: {
        id: userRow.id,
        nome: userRow.nome,
        email: userRow.email,
        telefone: userRow.telefone,
        endereco: userRow.endereco,
        role: userRow.role,
        autenticado: true,
      },
    });
  });

  app.get('/api/auth/me', requireAuth, async (req, res) => {
    const authUser = (req as Request & { authUser: AuthTokenPayload }).authUser;
    const userRow = await db.get<DbUserRow>('SELECT * FROM users WHERE id = ?', [authUser.userId]);
    if (!userRow) {
      res.status(404).json({ erro: 'Usuário não encontrado.' });
      return;
    }
    res.json({
      id: userRow.id,
      nome: userRow.nome,
      email: userRow.email,
      telefone: userRow.telefone,
      endereco: userRow.endereco,
      role: userRow.role,
      autenticado: true,
    });
  });

  app.put('/api/profile', requireAuth, async (req, res) => {
    const authUser = (req as Request & { authUser: AuthTokenPayload }).authUser;
    const { nome, email, telefone, endereco } = req.body || {};

    if (!nome || !email || !telefone) {
      res.status(400).json({ erro: 'Nome, e-mail e telefone são obrigatórios.' });
      return;
    }

    const emailNormalized = String(email).trim().toLowerCase();
    const conflict = await db.get<{ id: string }>(
      'SELECT id FROM users WHERE LOWER(email) = ? AND id != ?',
      [emailNormalized, authUser.userId]
    );
    if (conflict) {
      res.status(409).json({ erro: 'Este e-mail já está em uso por outra conta.' });
      return;
    }

    await db.run(
      'UPDATE users SET nome = ?, email = ?, telefone = ?, endereco = ? WHERE id = ?',
      [
        String(nome).trim(),
        emailNormalized,
        String(telefone).trim(),
        String(endereco || '').trim(),
        authUser.userId,
      ]
    );

    const updated = await db.get<DbUserRow>('SELECT * FROM users WHERE id = ?', [authUser.userId]);
    if (!updated) {
      res.status(404).json({ erro: 'Usuário não encontrado.' });
      return;
    }

    res.json({
      id: updated.id,
      nome: updated.nome,
      email: updated.email,
      telefone: updated.telefone,
      endereco: updated.endereco,
      role: updated.role,
      autenticado: true,
    });
  });

  // 3. Produtos / Cardápio
  app.get('/api/products', async (req, res) => {
    const categoria = req.query.categoria ? String(req.query.categoria) : '';
    const q = req.query.q ? String(req.query.q).trim().toLowerCase() : '';

    let rows: DbProductRow[];
    if (categoria && categoria !== 'Todos') {
      rows = await db.query<DbProductRow>(
        'SELECT * FROM products WHERE categoria = ? ORDER BY destaque DESC, created_at ASC',
        [categoria]
      );
    } else {
      rows = await db.query<DbProductRow>(
        'SELECT * FROM products ORDER BY destaque DESC, created_at ASC'
      );
    }

    let products = rows.map(mapProductRow);
    if (q) {
      products = products.filter(
        (p) => p.nome.toLowerCase().includes(q) || p.descricao.toLowerCase().includes(q)
      );
    }

    res.json(products);
  });

  app.post('/api/products', requireAdmin, async (req, res) => {
    const { nome, categoria, descricao, precoBase, imagem, personalizavel, destaque, massas, recheios, coberturas, tamanhos } =
      req.body || {};

    if (!nome || !categoria || !VALID_CATEGORIES.includes(categoria) || Number(precoBase) <= 0) {
      res.status(400).json({ erro: 'Dados do produto inválidos. Confira nome, categoria e preço.' });
      return;
    }

    const id = `prod-${Date.now()}`;
    const isPersonalizavel = Boolean(personalizavel);
    const opcoesJson = isPersonalizavel
      ? JSON.stringify({
          massas: massas || DEFAULT_CUSTOM_OPTIONS.massas,
          recheios: recheios || DEFAULT_CUSTOM_OPTIONS.recheios,
          coberturas: coberturas || DEFAULT_CUSTOM_OPTIONS.coberturas,
          tamanhos: tamanhos || DEFAULT_CUSTOM_OPTIONS.tamanhos,
        })
      : null;

    await db.run(
      `INSERT INTO products (id, nome, categoria, descricao, preco_base, imagem, personalizavel, destaque, opcoes_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        String(nome).trim(),
        categoria,
        String(descricao || 'Feito artesanalmente no ateliê com ingredientes selecionados.').trim(),
        Number(precoBase),
        String(imagem || 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80').trim(),
        isPersonalizavel ? 1 : 0,
        destaque ? 1 : 0,
        opcoesJson,
        new Date().toISOString(),
      ]
    );

    const created = await db.get<DbProductRow>('SELECT * FROM products WHERE id = ?', [id]);
    res.status(201).json(created ? mapProductRow(created) : null);
  });

  app.put('/api/products/:id', requireAdmin, async (req, res) => {
    const { id } = req.params;
    const existing = await db.get<DbProductRow>('SELECT * FROM products WHERE id = ?', [id]);
    if (!existing) {
      res.status(404).json({ erro: 'Produto não encontrado.' });
      return;
    }

    const { nome, categoria, descricao, precoBase, imagem, personalizavel, destaque, massas, recheios, coberturas, tamanhos } =
      req.body || {};

    const nextPersonalizavel =
      personalizavel !== undefined ? Boolean(personalizavel) : Boolean(Number(existing.personalizavel));
    const oldOpcoes = existing.opcoes_json ? JSON.parse(existing.opcoes_json) : {};
    const opcoesJson = nextPersonalizavel
      ? JSON.stringify({
          massas: massas || oldOpcoes.massas || DEFAULT_CUSTOM_OPTIONS.massas,
          recheios: recheios || oldOpcoes.recheios || DEFAULT_CUSTOM_OPTIONS.recheios,
          coberturas: coberturas || oldOpcoes.coberturas || DEFAULT_CUSTOM_OPTIONS.coberturas,
          tamanhos: tamanhos || oldOpcoes.tamanhos || DEFAULT_CUSTOM_OPTIONS.tamanhos,
        })
      : null;

    await db.run(
      `UPDATE products
       SET nome = ?, categoria = ?, descricao = ?, preco_base = ?, imagem = ?, personalizavel = ?, destaque = ?, opcoes_json = ?
       WHERE id = ?`,
      [
        nome ? String(nome).trim() : existing.nome,
        categoria && VALID_CATEGORIES.includes(categoria) ? categoria : existing.categoria,
        descricao !== undefined ? String(descricao).trim() : existing.descricao,
        precoBase !== undefined ? Number(precoBase) : Number(existing.preco_base),
        imagem ? String(imagem).trim() : existing.imagem,
        nextPersonalizavel ? 1 : 0,
        destaque !== undefined ? (destaque ? 1 : 0) : Number(existing.destaque),
        opcoesJson,
        id,
      ]
    );

    const updated = await db.get<DbProductRow>('SELECT * FROM products WHERE id = ?', [id]);
    res.json(updated ? mapProductRow(updated) : null);
  });

  app.delete('/api/products/:id', requireAdmin, async (req, res) => {
    const { id } = req.params;
    const existing = await db.get<DbProductRow>('SELECT id FROM products WHERE id = ?', [id]);
    if (!existing) {
      res.status(404).json({ erro: 'Produto não encontrado.' });
      return;
    }
    await db.run('DELETE FROM products WHERE id = ?', [id]);
    res.json({ sucesso: true });
  });

  // 4. Disponibilidade de Data e Encomendas
  app.get('/api/orders/availability', async (req, res) => {
    const date = req.query.date ? String(req.query.date) : '';
    const countRow = await db.get<{ total: number | string }>(
      "SELECT COUNT(*) AS total FROM orders WHERE data_entrega = ? AND status != 'Cancelado'",
      [date]
    );
    const activeCount = Number(countRow?.total || 0);
    const result = validarRegraDataServidor(date, activeCount);
    res.json({
      disponivel: result.disponivel,
      pedidosAtivos: result.pedidosAtivos,
      limiteMaximo: result.limiteMaximo,
      ...(result.motivo ? { motivo: result.motivo } : {}),
    });
  });

  app.get('/api/orders/mine', requireAuth, async (req, res) => {
    const authUser = (req as Request & { authUser: AuthTokenPayload }).authUser;
    const rows = await db.query<DbOrderRow>(
      'SELECT * FROM orders WHERE user_id = ? OR LOWER(cliente_email) = ? ORDER BY created_at DESC',
      [authUser.userId, authUser.email.toLowerCase()]
    );
    res.json(await hydrateOrders(db, rows));
  });

  app.get('/api/orders/protocol/:protocol', async (req, res) => {
    const raw = decodeURIComponent(String(req.params.protocol)).trim().toUpperCase();
    const withHash = raw.startsWith('#') ? raw : `#${raw}`;
    const row = await db.get<DbOrderRow>(
      'SELECT * FROM orders WHERE UPPER(id) = ? OR UPPER(id) = ?',
      [raw, withHash]
    );
    if (!row) {
      res.status(404).json({ erro: 'Nenhuma encomenda encontrada com este protocolo.' });
      return;
    }
    const [hydrated] = await hydrateOrders(db, [row]);
    res.json(hydrated);
  });

  app.post('/api/orders', async (req, res) => {
    const { dataEntrega, turno, cliente, itens, consentimentoLGPD } = req.body || {};
    const authUser = getBearerUser(req);

    if (!Array.isArray(itens) || itens.length === 0) {
      res.status(400).json({ erro: 'Adicione pelo menos um item ao carrinho.' });
      return;
    }

    if (!consentimentoLGPD) {
      res.status(400).json({ erro: 'É necessário autorizar o uso dos dados de contato.' });
      return;
    }

    if (!cliente?.nome || !cliente?.telefone || !cliente?.email) {
      res.status(400).json({ erro: 'Preencha nome, telefone e e-mail para contato.' });
      return;
    }

    if (!cliente.retiradaNaLoja && !cliente.endereco?.trim()) {
      res.status(400).json({ erro: 'Informe o endereço completo de entrega.' });
      return;
    }

    // Valida prazo e capacidade direto no banco de dados
    const countRow = await db.get<{ total: number | string }>(
      "SELECT COUNT(*) AS total FROM orders WHERE data_entrega = ? AND status != 'Cancelado'",
      [String(dataEntrega || '')]
    );
    const activeCount = Number(countRow?.total || 0);
    const dateValidation = validarRegraDataServidor(String(dataEntrega || ''), activeCount);

    if (!dateValidation.disponivel) {
      res.status(dateValidation.codigoHttp || 400).json({
        erro: dateValidation.motivo || 'Data de entrega indisponível.',
      });
      return;
    }

    // Gera protocolo único garantido
    let orderId = gerarNumeroProtocolo();
    while (await db.get<{ id: string }>('SELECT id FROM orders WHERE id = ?', [orderId])) {
      orderId = gerarNumeroProtocolo();
    }

    const now = new Date();
    const dataCriacao = `${now.toISOString().split('T')[0]} ${now.toTimeString().slice(0, 5)}`;
    const valorTotal = itens.reduce(
      (acc: number, item: { precoUnitario: number; quantidade: number }) =>
        acc + Number(item.precoUnitario) * Number(item.quantidade),
      0
    );

    const cleanEndereco = cliente.retiradaNaLoja
      ? 'Retirada no Ateliê (Rua Cel. Rennó, 142 - Centro)'
      : String(cliente.endereco).trim();

    await db.run(
      `INSERT INTO orders (id, user_id, data_criacao, data_entrega, turno, cliente_nome, cliente_telefone, cliente_email, cliente_endereco, retirada_na_loja, valor_total, status, consentimento_lgpd, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        orderId,
        authUser?.userId || null,
        dataCriacao,
        String(dataEntrega),
        String(turno || 'Tarde (14h às 18h)'),
        String(cliente.nome).trim(),
        String(cliente.telefone).trim(),
        String(cliente.email).trim().toLowerCase(),
        cleanEndereco,
        cliente.retiradaNaLoja ? 1 : 0,
        valorTotal,
        'Recebido',
        1,
        now.toISOString(),
      ]
    );

    for (let idx = 0; idx < itens.length; idx++) {
      const item = itens[idx];
      const itemId = `item-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`;
      await db.run(
        `INSERT INTO order_items (id, order_id, product_id, produto_nome, produto_categoria, produto_imagem, quantidade, preco_unitario, personalizacao_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          itemId,
          orderId,
          String(item.produto?.id || 'custom'),
          String(item.produto?.nome || 'Produto'),
          String(item.produto?.categoria || 'Bolos de Festa'),
          String(item.produto?.imagem || ''),
          Number(item.quantidade || 1),
          Number(item.precoUnitario || 0),
          item.personalizacao ? JSON.stringify(item.personalizacao) : null,
        ]
      );
    }

    const createdRow = await db.get<DbOrderRow>('SELECT * FROM orders WHERE id = ?', [orderId]);
    const [hydrated] = createdRow ? await hydrateOrders(db, [createdRow]) : [];
    res.status(201).json(hydrated);
  });

  // 5. Rotas Administrativas de Pedidos e Relatórios
  app.get('/api/orders', requireAdmin, async (_req, res) => {
    const rows = await db.query<DbOrderRow>('SELECT * FROM orders ORDER BY created_at DESC');
    res.json(await hydrateOrders(db, rows));
  });

  app.patch('/api/orders/:id/status', requireAdmin, async (req, res) => {
    const id = decodeURIComponent(String(req.params.id));
    const { status } = req.body || {};

    if (!VALID_STATUSES.includes(status)) {
      res.status(400).json({ erro: 'Status inválido.' });
      return;
    }

    const existing = await db.get<DbOrderRow>('SELECT * FROM orders WHERE id = ?', [id]);
    if (!existing) {
      res.status(404).json({ erro: 'Pedido não encontrado.' });
      return;
    }

    await db.run('UPDATE orders SET status = ? WHERE id = ?', [status, id]);
    const updatedRow = await db.get<DbOrderRow>('SELECT * FROM orders WHERE id = ?', [id]);
    const [hydrated] = updatedRow ? await hydrateOrders(db, [updatedRow]) : [];
    res.json(hydrated);
  });

  app.delete('/api/orders/:id', requireAdmin, async (req, res) => {
    const id = decodeURIComponent(String(req.params.id));
    const existing = await db.get<DbOrderRow>('SELECT id FROM orders WHERE id = ?', [id]);
    if (!existing) {
      res.status(404).json({ erro: 'Pedido não encontrado.' });
      return;
    }
    await db.run('DELETE FROM orders WHERE id = ?', [id]);
    res.json({ sucesso: true });
  });

  app.get('/api/stats', requireAdmin, async (_req, res) => {
    const allOrders = await db.query<DbOrderRow>('SELECT * FROM orders');
    const activeOrders = allOrders.filter((o) => o.status !== 'Cancelado');
    const faturamentoTotal = activeOrders.reduce((acc, o) => acc + Number(o.valor_total), 0);
    const ticketMedio = activeOrders.length > 0 ? faturamentoTotal / activeOrders.length : 0;

    const porStatus = VALID_STATUSES.map((st) => ({
      status: st,
      count: allOrders.filter((o) => o.status === st).length,
    }));

    const itemRows = await db.query<{
      produto_nome: string;
      quantidade: number | string;
      preco_unitario: number | string;
    }>(
      `SELECT oi.produto_nome, oi.quantidade, oi.preco_unitario
       FROM order_items oi
       INNER JOIN orders o ON o.id = oi.order_id
       WHERE o.status != 'Cancelado'`
    );

    const rankingMap = new Map<string, { nome: string; qtd: number; receita: number }>();
    for (const item of itemRows) {
      const prev = rankingMap.get(item.produto_nome) || {
        nome: item.produto_nome,
        qtd: 0,
        receita: 0,
      };
      const qty = Number(item.quantidade);
      prev.qtd += qty;
      prev.receita += Number(item.preco_unitario) * qty;
      rankingMap.set(item.produto_nome, prev);
    }

    const rankingProdutos = Array.from(rankingMap.values()).sort((a, b) => b.qtd - a.qtd);

    res.json({
      totalPedidos: allOrders.length,
      pedidosAtivos: activeOrders.length,
      faturamentoTotal,
      ticketMedio,
      porStatus,
      rankingProdutos,
      databaseEngine: db.engine,
    });
  });

  // Fallback JSON para rotas /api não encontradas
  app.use('/api', (_req, res) => {
    res.status(404).json({ erro: 'Endpoint da API não encontrado.' });
  });

  return app;
}
