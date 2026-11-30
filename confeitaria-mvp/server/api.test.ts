import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createDatabase, type DatabaseAdapter } from './db.js';
import { createApp } from './app.js';
import { calcularDataMinimaAntecedencia, formatDateToYMD } from './rules.js';

describe('API REST e Banco de Dados SQL (Integração)', () => {
  let db: DatabaseAdapter;
  let app: ReturnType<typeof createApp>;

  beforeEach(async () => {
    db = await createDatabase({ sqlitePath: ':memory:' });
    app = createApp(db);
  });

  afterEach(async () => {
    await db.close();
  });

  it('GET /api/health deve confirmar banco ativo e 16 produtos semeados', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.database).toBe('sqlite');
    expect(res.body.productsCount).toBe(16);
    expect(res.body.ordersCount).toBe(7);
  });

  it('GET /api/products deve listar 16 produtos e filtrar por categoria Kits Festa e busca', async () => {
    const allRes = await request(app).get('/api/products');
    expect(allRes.status).toBe(200);
    expect(allRes.body).toHaveLength(16);

    const kitsRes = await request(app).get('/api/products?categoria=Kits%20Festa');
    expect(kitsRes.status).toBe(200);
    expect(kitsRes.body).toHaveLength(3);

    const searchRes = await request(app).get('/api/products?q=pistache');
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.length).toBeGreaterThanOrEqual(1);
  });

  it('POST /api/auth/register e /api/auth/login devem salvar senha com hash e autenticar com JWT', async () => {
    const regRes = await request(app).post('/api/auth/register').send({
      nome: 'Marina Silveira',
      telefone: '(35) 99888-7766',
      email: 'marina@teste.com',
      endereco: 'Rua Nova, 100',
      senha: 'segredo123',
    });

    expect(regRes.status).toBe(201);
    expect(regRes.body.token).toBeTruthy();
    expect(regRes.body.user.email).toBe('marina@teste.com');

    // Confirma no banco SQL que a senha NÃO foi salva em texto puro
    const row = await db.get<{ senha_hash: string }>(
      'SELECT senha_hash FROM users WHERE email = ?',
      ['marina@teste.com']
    );
    expect(row?.senha_hash).toBeTruthy();
    expect(row?.senha_hash).not.toBe('segredo123');
    expect(row?.senha_hash).toContain(':');

    // Login válido
    const loginOk = await request(app).post('/api/auth/login').send({
      email: 'marina@teste.com',
      senha: 'segredo123',
    });
    expect(loginOk.status).toBe(200);
    expect(loginOk.body.token).toBeTruthy();

    // Senha errada
    const loginFail = await request(app).post('/api/auth/login').send({
      email: 'marina@teste.com',
      senha: 'errada',
    });
    expect(loginFail.status).toBe(401);
  });

  it('Rotas administrativas devem exigir autenticação e papel admin', async () => {
    const noAuth = await request(app).get('/api/orders');
    expect(noAuth.status).toBe(401);

    const clientLogin = await request(app).post('/api/auth/login').send({
      email: 'paulo.vinicius@unifei.edu.br',
      senha: '123456',
    });
    const clientToken = clientLogin.body.token;

    const clientForbidden = await request(app)
      .get('/api/orders')
      .set('Authorization', `Bearer ${clientToken}`);
    expect(clientForbidden.status).toBe(403);

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@laineefabiola.com.br',
      senha: 'confeitaria2026',
    });
    const adminToken = adminLogin.body.token;

    const adminOk = await request(app)
      .get('/api/orders')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminOk.status).toBe(200);
    expect(adminOk.body.length).toBe(7);
  });

  it('CRUD completo de produtos deve persistir no banco SQL', async () => {
    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@laineefabiola.com.br',
      senha: 'confeitaria2026',
    });
    const token = adminLogin.body.token;

    const createRes = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${token}`)
      .send({
        nome: 'Bolo de Nozes Especial',
        categoria: 'Bolos de Festa',
        descricao: 'Receita especial de nozes.',
        precoBase: 120,
        personalizavel: true,
      });
    expect(createRes.status).toBe(201);
    const createdId = createRes.body.id;

    const updateRes = await request(app)
      .put(`/api/products/${createdId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ precoBase: 132 });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.precoBase).toBe(132);

    const delRes = await request(app)
      .delete(`/api/products/${createdId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(delRes.status).toBe(200);

    const listRes = await request(app).get('/api/products');
    expect(listRes.body).toHaveLength(16);
  });

  it('POST /api/orders deve validar prazo, bloquear data lotada, gravar no banco e permitir consulta por protocolo', async () => {
    const dataAberta = formatDateToYMD(calcularDataMinimaAntecedencia(3));
    const dataLotada = formatDateToYMD(calcularDataMinimaAntecedencia(5));

    // Data lotada (5/5 pedidos) deve retornar 409
    const availFull = await request(app).get(`/api/orders/availability?date=${dataLotada}`);
    expect(availFull.body.disponivel).toBe(false);
    expect(availFull.body.pedidosAtivos).toBe(5);

    const lotadaOrder = await request(app).post('/api/orders').send({
      dataEntrega: dataLotada,
      turno: 'Tarde (14h às 18h)',
      cliente: {
        nome: 'Teste Bloqueio',
        telefone: '(35) 99999-0000',
        email: 'bloqueio@teste.com',
        endereco: 'Centro',
        retiradaNaLoja: true,
      },
      itens: [
        {
          id: 'item-teste',
          produto: { id: 'prod-1', nome: 'Bolo Clássico de Aniversário', categoria: 'Bolos de Festa', imagem: '' },
          precoUnitario: 85,
          quantidade: 1,
        },
      ],
      consentimentoLGPD: true,
    });
    expect(lotadaOrder.status).toBe(409);

    // Data aberta (2/5 pedidos) deve gravar no banco
    const validOrder = await request(app).post('/api/orders').send({
      dataEntrega: dataAberta,
      turno: 'Manhã (09h às 12h)',
      cliente: {
        nome: 'Cliente Real Banco',
        telefone: '(35) 98888-1111',
        email: 'cliente@banco.com',
        endereco: 'Itajubá',
        retiradaNaLoja: true,
      },
      itens: [
        {
          id: 'item-ok',
          produto: { id: 'prod-1', nome: 'Bolo Clássico de Aniversário', categoria: 'Bolos de Festa', imagem: '' },
          precoUnitario: 150,
          quantidade: 1,
        },
      ],
      consentimentoLGPD: true,
    });
    expect(validOrder.status).toBe(201);
    const protocol = validOrder.body.id;
    expect(protocol).toMatch(/^#LF-2026-\d{4}$/);

    // Consulta no banco pelo protocolo
    const lookupRes = await request(app).get(`/api/orders/protocol/${encodeURIComponent(protocol)}`);
    expect(lookupRes.status).toBe(200);
    expect(lookupRes.body.cliente.nome).toBe('Cliente Real Banco');
    expect(lookupRes.body.valorTotal).toBe(150);
  });

  it('PATCH /api/orders/:id/status e GET /api/stats devem atualizar status e calcular indicadores reais', async () => {
    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@laineefabiola.com.br',
      senha: 'confeitaria2026',
    });
    const token = adminLogin.body.token;

    const patchRes = await request(app)
      .patch(`/api/orders/${encodeURIComponent('#LF-2026-1012')}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'Entregue' });

    expect(patchRes.status).toBe(200);
    expect(patchRes.body.status).toBe('Entregue');

    const statsRes = await request(app)
      .get('/api/stats')
      .set('Authorization', `Bearer ${token}`);
    expect(statsRes.status).toBe(200);
    expect(statsRes.body.totalPedidos).toBe(7);
    expect(statsRes.body.faturamentoTotal).toBeGreaterThan(0);
    expect(statsRes.body.rankingProdutos.length).toBeGreaterThan(0);
  });
});
