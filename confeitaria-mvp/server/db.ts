import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import pg from 'pg';
import { hashPassword } from './security.js';
import { SEED_PRODUCTS, buildSeedOrders } from './seedData.js';

export interface DatabaseAdapter {
  engine: 'sqlite' | 'postgresql';
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  get<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T | undefined>;
  run(sql: string, params?: unknown[]): Promise<void>;
  close(): Promise<void>;
}

/**
 * Converte placeholders ? (padrão SQLite) para $1, $2, ... (padrão PostgreSQL)
 */
function convertPlaceholdersToPg(sql: string): string {
  let index = 0;
  return sql.replace(/\?/g, () => {
    index += 1;
    return `$${index}`;
  });
}

export async function createDatabase(options?: {
  sqlitePath?: string;
  databaseUrl?: string;
}): Promise<DatabaseAdapter> {
  const databaseUrl = options?.databaseUrl !== undefined ? options.databaseUrl : process.env.DATABASE_URL;
  const isMemoryTest = options?.sqlitePath === ':memory:';

  if (databaseUrl && !isMemoryTest) {
    const pool = new pg.Pool({
      connectionString: databaseUrl,
      ssl: databaseUrl.includes('localhost') || databaseUrl.includes('127.0.0.1')
        ? false
        : { rejectUnauthorized: false },
    });

    const adapter: DatabaseAdapter = {
      engine: 'postgresql',
      async query<T>(sql: string, params: unknown[] = []): Promise<T[]> {
        const result = await pool.query(convertPlaceholdersToPg(sql), params);
        return result.rows as T[];
      },
      async get<T>(sql: string, params: unknown[] = []): Promise<T | undefined> {
        const result = await pool.query(convertPlaceholdersToPg(sql), params);
        return result.rows[0] as T | undefined;
      },
      async run(sql: string, params: unknown[] = []): Promise<void> {
        await pool.query(convertPlaceholdersToPg(sql), params);
      },
      async close(): Promise<void> {
        await pool.end();
      },
    };

    await initializeSchema(adapter);
    await seedDatabaseIfEmpty(adapter);
    return adapter;
  }

  // SQLite nativo (Node 24 node:sqlite)
  const dbPath =
    options?.sqlitePath ||
    process.env.SQLITE_PATH ||
    path.resolve(process.cwd(), 'data', 'confeitaria.db');

  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const sqlite = new DatabaseSync(dbPath);
  sqlite.exec('PRAGMA foreign_keys = ON;');

  const adapter: DatabaseAdapter = {
    engine: 'sqlite',
    async query<T>(sql: string, params: unknown[] = []): Promise<T[]> {
      const stmt = sqlite.prepare(sql);
      return stmt.all(...(params as SQLInputValue[])) as T[];
    },
    async get<T>(sql: string, params: unknown[] = []): Promise<T | undefined> {
      const stmt = sqlite.prepare(sql);
      return stmt.get(...(params as SQLInputValue[])) as T | undefined;
    },
    async run(sql: string, params: unknown[] = []): Promise<void> {
      const stmt = sqlite.prepare(sql);
      stmt.run(...(params as SQLInputValue[]));
    },
    async close(): Promise<void> {
      sqlite.close();
    },
  };

  await initializeSchema(adapter);
  await seedDatabaseIfEmpty(adapter);
  return adapter;
}

async function initializeSchema(db: DatabaseAdapter): Promise<void> {
  await db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      nome TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      telefone TEXT NOT NULL,
      endereco TEXT NOT NULL,
      senha_hash TEXT NOT NULL,
      role TEXT NOT NULL,
      created_at TEXT NOT NULL
    )
  `);

  await db.run(`
    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      nome TEXT NOT NULL,
      categoria TEXT NOT NULL,
      descricao TEXT NOT NULL,
      preco_base REAL NOT NULL,
      imagem TEXT NOT NULL,
      personalizavel INTEGER NOT NULL,
      destaque INTEGER NOT NULL DEFAULT 0,
      opcoes_json TEXT,
      created_at TEXT NOT NULL
    )
  `);

  await db.run(`
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      data_criacao TEXT NOT NULL,
      data_entrega TEXT NOT NULL,
      turno TEXT NOT NULL,
      cliente_nome TEXT NOT NULL,
      cliente_telefone TEXT NOT NULL,
      cliente_email TEXT NOT NULL,
      cliente_endereco TEXT NOT NULL,
      retirada_na_loja INTEGER NOT NULL,
      valor_total REAL NOT NULL,
      status TEXT NOT NULL,
      consentimento_lgpd INTEGER NOT NULL,
      created_at TEXT NOT NULL
    )
  `);

  await db.run(`
    CREATE TABLE IF NOT EXISTS order_items (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id TEXT NOT NULL,
      produto_nome TEXT NOT NULL,
      produto_categoria TEXT NOT NULL,
      produto_imagem TEXT NOT NULL,
      quantidade INTEGER NOT NULL,
      preco_unitario REAL NOT NULL,
      personalizacao_json TEXT
    )
  `);
}

async function seedDatabaseIfEmpty(db: DatabaseAdapter): Promise<void> {
  const now = new Date().toISOString();

  const userCountRow = await db.get<{ total: number | string }>('SELECT COUNT(*) AS total FROM users');
  if (Number(userCountRow?.total || 0) === 0) {
    await db.run(
      'INSERT INTO users (id, nome, email, telefone, endereco, senha_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [
        'user-paulo',
        'Paulo Vinícius',
        'paulo.vinicius@unifei.edu.br',
        '(35) 99765-4321',
        'Campus Universitário UNIFEI, Av. BPS 1303, Itajubá - MG',
        hashPassword('123456'),
        'cliente',
        now,
      ]
    );

    await db.run(
      'INSERT INTO users (id, nome, email, telefone, endereco, senha_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [
        'user-admin',
        'Laine & Fabíola (Confeiteiras)',
        'admin@laineefabiola.com.br',
        '(35) 99999-8888',
        'Rua Cel. Rennó, 142 - Centro, Itajubá - MG',
        hashPassword('confeitaria2026'),
        'admin',
        now,
      ]
    );
  }

  // Sincroniza / faz upsert de todos os 16 produtos padrão a cada boot (mantém fotos e opções sempre atualizadas)
  for (let i = 0; i < SEED_PRODUCTS.length; i++) {
    const prod = SEED_PRODUCTS[i];
    const opcoesJson = prod.personalizavel
      ? JSON.stringify({
          massas: prod.massas,
          recheios: prod.recheios,
          coberturas: prod.coberturas,
          tamanhos: prod.tamanhos,
        })
      : null;

    const existing = await db.get<{ id: string }>('SELECT id FROM products WHERE id = ?', [prod.id]);
    if (!existing) {
      await db.run(
        `INSERT INTO products (id, nome, categoria, descricao, preco_base, imagem, personalizavel, destaque, opcoes_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          prod.id,
          prod.nome,
          prod.categoria,
          prod.descricao,
          prod.precoBase,
          prod.imagem,
          prod.personalizavel ? 1 : 0,
          prod.destaque ? 1 : 0,
          opcoesJson,
          new Date(Date.now() + i * 1000).toISOString(),
        ]
      );
    } else {
      await db.run(
        `UPDATE products
         SET nome = ?, categoria = ?, descricao = ?, preco_base = ?, imagem = ?, personalizavel = ?, destaque = ?, opcoes_json = ?
         WHERE id = ?`,
        [
          prod.nome,
          prod.categoria,
          prod.descricao,
          prod.precoBase,
          prod.imagem,
          prod.personalizavel ? 1 : 0,
          prod.destaque ? 1 : 0,
          opcoesJson,
          prod.id,
        ]
      );
    }
  }

  const orderCountRow = await db.get<{ total: number | string }>('SELECT COUNT(*) AS total FROM orders');
  if (Number(orderCountRow?.total || 0) === 0) {
    const seedOrders = buildSeedOrders();
    for (let i = 0; i < seedOrders.length; i++) {
      const ord = seedOrders[i];
      await db.run(
        `INSERT INTO orders (id, user_id, data_criacao, data_entrega, turno, cliente_nome, cliente_telefone, cliente_email, cliente_endereco, retirada_na_loja, valor_total, status, consentimento_lgpd, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          ord.id,
          ord.userId,
          ord.dataCriacao,
          ord.dataEntrega,
          ord.turno,
          ord.cliente.nome,
          ord.cliente.telefone,
          ord.cliente.email,
          ord.cliente.endereco,
          ord.cliente.retiradaNaLoja ? 1 : 0,
          ord.valorTotal,
          ord.status,
          ord.consentimentoLGPD ? 1 : 0,
          new Date(Date.now() - (seedOrders.length - i) * 60000).toISOString(),
        ]
      );

      for (const item of ord.itens) {
        await db.run(
          `INSERT INTO order_items (id, order_id, product_id, produto_nome, produto_categoria, produto_imagem, quantidade, preco_unitario, personalizacao_json)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            item.id,
            ord.id,
            item.produto.id,
            item.produto.nome,
            item.produto.categoria,
            item.produto.imagem,
            item.quantidade,
            item.precoUnitario,
            'personalizacao' in item && item.personalizacao ? JSON.stringify(item.personalizacao) : null,
          ]
        );
      }
    }
  }
}
