import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

export interface AuthTokenPayload {
  userId: string;
  email: string;
  role: 'cliente' | 'admin';
  exp: number;
}

const DEFAULT_SECRET = 'laine-fabiola-dev-secret-2026';

function getJwtSecret(): string {
  return process.env.JWT_SECRET || DEFAULT_SECRET;
}

/**
 * Gera hash criptográfico seguro usando scrypt e salt aleatório de 16 bytes
 */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

/**
 * Compara a senha informada com o hash salvo em tempo constante
 */
export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  if (!salt || !originalHex) return false;

  const derived = scryptSync(password, salt, 64);
  const original = Buffer.from(originalHex, 'hex');
  if (derived.length !== original.length) return false;

  return timingSafeEqual(derived, original);
}

/**
 * Assina token no padrão JWT (HMAC-SHA256) válido por 4 horas
 */
export function signToken(
  payload: Omit<AuthTokenPayload, 'exp'>,
  expiresInSeconds = 4 * 60 * 60
): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const fullPayload: AuthTokenPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + expiresInSeconds,
  };
  const body = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const signature = createHmac('sha256', getJwtSecret())
    .update(`${header}.${body}`)
    .digest('base64url');

  return `${header}.${body}.${signature}`;
}

/**
 * Valida assinatura e expiração de um token JWT
 */
export function verifyToken(token: string): AuthTokenPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, body, sig] = parts;

    const expectedSig = createHmac('sha256', getJwtSecret())
      .update(`${header}.${body}`)
      .digest('base64url');

    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length || !timingSafeEqual(sigBuf, expectedBuf)) {
      return null;
    }

    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as AuthTokenPayload;
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}
