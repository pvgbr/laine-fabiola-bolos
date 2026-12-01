import { Order } from '../types';

/**
 * Formata um objeto Date no padrão YYYY-MM-DD
 */
export function formatDateToYMD(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Formata YYYY-MM-DD para DD/MM/YYYY
 */
export function formatYMDToBR(ymd: string): string {
  if (!ymd) return '';
  const parts = ymd.split('-');
  if (parts.length !== 3) return ymd;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function normalizeBaseDate(dataBase?: Date): Date {
  if (dataBase) {
    const d = new Date(dataBase);
    d.setHours(0, 0, 0, 0);
    return d;
  }
  const brStr = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
  const [y, m, d] = brStr.split('-').map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

/**
 * Calcula a data mínima permitida considerando N dias úteis de antecedência.
 * Exclui sábados (6) e domingos (0).
 */
export function calcularDataMinimaAntecedencia(diasUteisNecessarios = 3, dataBase?: Date): Date {
  const data = normalizeBaseDate(dataBase);

  let diasUteisContados = 0;
  while (diasUteisContados < diasUteisNecessarios) {
    data.setDate(data.getDate() + 1);
    const diaSemana = data.getDay();
    // 0 = Domingo, 6 = Sábado
    if (diaSemana !== 0 && diaSemana !== 6) {
      diasUteisContados++;
    }
  }

  while (data.getDay() === 0) {
    data.setDate(data.getDate() + 1);
  }

  return data;
}

/**
 * Verifica se a data atende à antecedência mínima e se não excedeu 5 pedidos/dia
 */
export function verificarDisponibilidadeData(
  dataStr: string,
  orders: Order[],
  dataBase?: Date
): { disponivel: boolean; pedidosAtivos: number; limiteMaximo: number; motivo?: string } {
  const LIMITE_MAXIMO = 5;

  if (!dataStr) {
    return { disponivel: false, pedidosAtivos: 0, limiteMaximo: LIMITE_MAXIMO, motivo: 'Selecione uma data para entrega' };
  }

  const [ano, mes, dia] = dataStr.split('-').map(Number);
  const dataDesejada = new Date(ano, mes - 1, dia);
  dataDesejada.setHours(0, 0, 0, 0);

  if (dataDesejada.getDay() === 0) {
    return {
      disponivel: false,
      pedidosAtivos: 0,
      limiteMaximo: LIMITE_MAXIMO,
      motivo: 'Nosso ateliê não realiza entregas aos domingos.',
    };
  }

  const dataMinima = calcularDataMinimaAntecedencia(3, dataBase);
  if (dataDesejada < dataMinima) {
    return {
      disponivel: false,
      pedidosAtivos: 0,
      limiteMaximo: LIMITE_MAXIMO,
      motivo: `Trabalhamos sob encomenda com antecedência mínima de 3 dias úteis (primeira data livre: ${formatYMDToBR(
        formatDateToYMD(dataMinima)
      )}).`,
    };
  }

  const pedidosAtivos = orders.filter(
    (o) => o.dataEntrega === dataStr && o.status !== 'Cancelado'
  ).length;

  if (pedidosAtivos >= LIMITE_MAXIMO) {
    return {
      disponivel: false,
      pedidosAtivos,
      limiteMaximo: LIMITE_MAXIMO,
      motivo: `Data lotada! Já atingimos o limite diário de ${LIMITE_MAXIMO} encomendas artesanais para este dia. Por favor, selecione outra data disponível.`,
    };
  }

  return {
    disponivel: true,
    pedidosAtivos,
    limiteMaximo: LIMITE_MAXIMO,
  };
}

/**
 * Calcula o valor final de um item personalizado somando preço base e acréscimos
 */
export function calcularPrecoPersonalizado(
  precoBase: number,
  selecao: {
    massa?: { acrescimo: number };
    recheio?: { acrescimo: number };
    cobertura?: { acrescimo: number };
    tamanho?: { acrescimo: number };
  }
): number {
  return (
    precoBase +
    (selecao.massa?.acrescimo || 0) +
    (selecao.recheio?.acrescimo || 0) +
    (selecao.cobertura?.acrescimo || 0) +
    (selecao.tamanho?.acrescimo || 0)
  );
}

/**
 * Valida credenciais da conta administrativa da confeitaria
 */
export function autenticarAdmin(email: string, senha: string): boolean {
  const emailNormalizado = email.trim().toLowerCase();
  return emailNormalizado === 'admin@laineefabiola.com.br' && senha === 'confeitaria2026';
}

/**
 * Valida campos essenciais no cadastro de novo cliente
 */
export function validarDadosCadastro(dados: {
  nome: string;
  email: string;
  telefone: string;
  senha: string;
}): { valido: boolean; erro?: string } {
  if (!dados.nome.trim() || dados.nome.trim().length < 2) {
    return { valido: false, erro: 'Informe seu nome completo.' };
  }
  if (!dados.telefone.trim() || dados.telefone.replace(/\D/g, '').length < 8) {
    return { valido: false, erro: 'Informe um telefone ou WhatsApp válido.' };
  }
  if (!dados.email.trim() || !dados.email.includes('@')) {
    return { valido: false, erro: 'Informe um e-mail válido.' };
  }
  if (!dados.senha || dados.senha.length < 4) {
    return { valido: false, erro: 'A senha deve ter pelo menos 4 caracteres.' };
  }
  return { valido: true };
}

/**
 * Gera link direto para o WhatsApp com mensagem formatada
 */
export function gerarLinkWhatsApp(order: Order, telefoneConfeitaria = '5535999998888'): string {
  let mensagem = `🎂 *Novo Pedido - Laine & Fabíola Bolos*\n`;
  mensagem += `*Protocolo:* ${order.id}\n`;
  mensagem += `*Data do Pedido:* ${order.dataCriacao}\n\n`;

  mensagem += `👤 *Dados do Cliente:*\n`;
  mensagem += `• *Nome:* ${order.cliente.nome}\n`;
  mensagem += `• *Telefone:* ${order.cliente.telefone}\n`;
  mensagem += `• *E-mail:* ${order.cliente.email}\n`;
  mensagem += `• *Tipo de Entrega:* ${
    order.cliente.retiradaNaLoja ? 'Retirada no Ateliê' : `Entrega no endereço: ${order.cliente.endereco}`
  }\n\n`;

  mensagem += `📅 *Agendamento:*\n`;
  mensagem += `• *Data de Entrega:* ${formatYMDToBR(order.dataEntrega)}\n`;
  mensagem += `• *Turno:* ${order.turno}\n\n`;

  mensagem += `🍰 *Itens da Encomenda:*\n`;
  order.itens.forEach((item, idx) => {
    mensagem += `${idx + 1}. *${item.produto.nome}* (${item.quantidade}x)\n`;
    if (item.personalizacao) {
      mensagem += `   - Massa: ${item.personalizacao.massa.nome}\n`;
      mensagem += `   - Recheio: ${item.personalizacao.recheio.nome}\n`;
      mensagem += `   - Cobertura: ${item.personalizacao.cobertura.nome}\n`;
      mensagem += `   - Tamanho: ${item.personalizacao.tamanho.nome} (${item.personalizacao.tamanho.fatias})\n`;
      if (item.personalizacao.observacao) {
        mensagem += `   - Obs: ${item.personalizacao.observacao}\n`;
      }
    }
    mensagem += `   - Subtotal: R$ ${(item.precoUnitario * item.quantidade).toFixed(2).replace('.', ',')}\n`;
  });

  mensagem += `\n💰 *Valor Total:* R$ ${order.valorTotal.toFixed(2).replace('.', ',')}\n`;
  mensagem += `\n_Olá! Confirmo o envio da minha encomenda pelo site. Aguardo orientações para o acerto!_`;

  return `https://wa.me/${telefoneConfeitaria}?text=${encodeURIComponent(mensagem)}`;
}

/**
 * Gera um protocolo no padrão #LF-2026-XXXX
 */
export function gerarNumeroProtocolo(): string {
  const randomNum = Math.floor(1000 + Math.random() * 9000);
  return `#LF-2026-${randomNum}`;
}
