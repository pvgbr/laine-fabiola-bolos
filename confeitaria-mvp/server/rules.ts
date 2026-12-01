export const LIMITE_MAXIMO_DIARIO = 5;

export function formatDateToYMD(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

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
  // Garante o dia civil no fuso do Brasil (America/Sao_Paulo) mesmo em servidores UTC (Render)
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
 * Calcula a data mínima permitida considerando N dias úteis de antecedência
 */
export function calcularDataMinimaAntecedencia(diasUteisNecessarios = 3, dataBase?: Date): Date {
  const data = normalizeBaseDate(dataBase);

  let diasUteisContados = 0;
  while (diasUteisContados < diasUteisNecessarios) {
    data.setDate(data.getDate() + 1);
    const diaSemana = data.getDay();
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
 * Valida regras de domingo, 3 dias úteis e cota máxima diária usando a contagem real vinda do banco
 */
export function validarRegraDataServidor(
  dataStr: string,
  pedidosAtivosNoDia: number,
  dataBase?: Date
): { disponivel: boolean; pedidosAtivos: number; limiteMaximo: number; motivo?: string; codigoHttp?: number } {
  if (!dataStr || !/^\d{4}-\d{2}-\d{2}$/.test(dataStr)) {
    return {
      disponivel: false,
      pedidosAtivos: 0,
      limiteMaximo: LIMITE_MAXIMO_DIARIO,
      motivo: 'Selecione uma data válida para entrega.',
      codigoHttp: 400,
    };
  }

  const [ano, mes, dia] = dataStr.split('-').map(Number);
  const dataDesejada = new Date(ano, mes - 1, dia);
  dataDesejada.setHours(0, 0, 0, 0);

  if (Number.isNaN(dataDesejada.getTime())) {
    return {
      disponivel: false,
      pedidosAtivos: 0,
      limiteMaximo: LIMITE_MAXIMO_DIARIO,
      motivo: 'Data informada inválida.',
      codigoHttp: 400,
    };
  }

  if (dataDesejada.getDay() === 0) {
    return {
      disponivel: false,
      pedidosAtivos: pedidosAtivosNoDia,
      limiteMaximo: LIMITE_MAXIMO_DIARIO,
      motivo: 'Nosso ateliê não realiza entregas aos domingos.',
      codigoHttp: 400,
    };
  }

  const dataMinima = calcularDataMinimaAntecedencia(3, dataBase);
  if (dataDesejada < dataMinima) {
    return {
      disponivel: false,
      pedidosAtivos: pedidosAtivosNoDia,
      limiteMaximo: LIMITE_MAXIMO_DIARIO,
      motivo: `Trabalhamos sob encomenda com antecedência mínima de 3 dias úteis (primeira data livre: ${formatYMDToBR(
        formatDateToYMD(dataMinima)
      )}).`,
      codigoHttp: 400,
    };
  }

  if (pedidosAtivosNoDia >= LIMITE_MAXIMO_DIARIO) {
    return {
      disponivel: false,
      pedidosAtivos: pedidosAtivosNoDia,
      limiteMaximo: LIMITE_MAXIMO_DIARIO,
      motivo: `Data lotada! Já atingimos o limite diário de ${LIMITE_MAXIMO_DIARIO} encomendas artesanais para este dia. Por favor, selecione outra data disponível.`,
      codigoHttp: 409,
    };
  }

  return {
    disponivel: true,
    pedidosAtivos: pedidosAtivosNoDia,
    limiteMaximo: LIMITE_MAXIMO_DIARIO,
  };
}

export function gerarNumeroProtocolo(): string {
  const randomNum = Math.floor(1000 + Math.random() * 9000);
  return `#LF-2026-${randomNum}`;
}
