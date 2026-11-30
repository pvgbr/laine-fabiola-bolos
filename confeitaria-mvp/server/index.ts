import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createDatabase } from './db.js';
import { createApp } from './app.js';

async function bootstrap() {
  const db = await createDatabase();
  const app = createApp(db);

  // Em produção (ex: Render), serve os arquivos estáticos compilados do React em dist/
  const distPath = path.resolve(process.cwd(), 'dist');
  if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3001);
  app.listen(port, () => {
    console.log(`[Laine & Fabiola API] Servidor rodando na porta ${port} (Banco: ${db.engine})`);
  });
}

bootstrap().catch((err) => {
  console.error('Falha ao iniciar o servidor:', err);
  process.exit(1);
});
