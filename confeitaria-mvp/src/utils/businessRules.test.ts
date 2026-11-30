import { describe, it, expect } from 'vitest';
import {
  formatDateToYMD,
  formatYMDToBR,
  calcularDataMinimaAntecedencia,
  verificarDisponibilidadeData,
  calcularPrecoPersonalizado,
  autenticarAdmin,
  validarDadosCadastro,
  gerarLinkWhatsApp,
  gerarNumeroProtocolo,
} from './businessRules';
import { INITIAL_PRODUCTS, createInitialOrders } from '../data/mockData';
import { Order } from '../types';

const DATA_BASE_TESTE = new Date(2026, 10, 9); // 09/11/2026 (Segunda-feira)
const PEDIDOS_DEMO = createInitialOrders(DATA_BASE_TESTE);

describe('Formatação de Datas', () => {
  it('deve formatar objeto Date para YYYY-MM-DD corretamente', () => {
    const data = new Date(2026, 10, 9);
    expect(formatDateToYMD(data)).toBe('2026-11-09');
  });

  it('deve converter YYYY-MM-DD para o padrão brasileiro DD/MM/YYYY', () => {
    expect(formatYMDToBR('2026-11-16')).toBe('16/11/2026');
    expect(formatYMDToBR('')).toBe('');
  });
});

describe('Regra de Antecedência Mínima (3 dias úteis)', () => {
  it('deve calcular 3 dias úteis na mesma semana (Segunda -> Quinta)', () => {
    const minima = calcularDataMinimaAntecedencia(3, DATA_BASE_TESTE);
    expect(formatDateToYMD(minima)).toBe('2026-11-12');
  });

  it('deve pular sábado e domingo ao contar os 3 dias úteis (Quinta -> Terça)', () => {
    const quinta = new Date(2026, 10, 12);
    const minima = calcularDataMinimaAntecedencia(3, quinta);
    expect(formatDateToYMD(minima)).toBe('2026-11-17');
  });

  it('deve pular sábado e domingo partindo da sexta-feira (Sexta -> Quarta)', () => {
    const sexta = new Date(2026, 10, 13);
    const minima = calcularDataMinimaAntecedencia(3, sexta);
    expect(formatDateToYMD(minima)).toBe('2026-11-18');
  });
});

describe('Disponibilidade de Data e Limite Diário (5 encomendas/dia)', () => {
  it('deve criar agenda inicial com 2 pedidos na 1ª data válida e 5 na data lotada', () => {
    const dataAberta = formatDateToYMD(calcularDataMinimaAntecedencia(3, DATA_BASE_TESTE));
    const dataLotada = formatDateToYMD(calcularDataMinimaAntecedencia(5, DATA_BASE_TESTE));

    expect(PEDIDOS_DEMO.filter((o) => o.dataEntrega === dataAberta).length).toBe(2);
    expect(PEDIDOS_DEMO.filter((o) => o.dataEntrega === dataLotada).length).toBe(5);
  });

  it('deve recusar quando nenhuma data for informada', () => {
    const res = verificarDisponibilidadeData('', PEDIDOS_DEMO, DATA_BASE_TESTE);
    expect(res.disponivel).toBe(false);
    expect(res.motivo).toContain('Selecione uma data');
  });

  it('deve recusar entregas aos domingos', () => {
    const res = verificarDisponibilidadeData('2026-11-15', PEDIDOS_DEMO, DATA_BASE_TESTE);
    expect(res.disponivel).toBe(false);
    expect(res.motivo).toContain('domingos');
  });

  it('deve recusar datas com menos de 3 dias úteis de antecedência', () => {
    const res = verificarDisponibilidadeData('2026-11-11', PEDIDOS_DEMO, DATA_BASE_TESTE);
    expect(res.disponivel).toBe(false);
    expect(res.motivo).toContain('3 dias úteis');
  });

  it('deve aceitar data válida com vagas disponíveis (2 de 5 ocupadas)', () => {
    const dataAberta = formatDateToYMD(calcularDataMinimaAntecedencia(3, DATA_BASE_TESTE));
    const res = verificarDisponibilidadeData(dataAberta, PEDIDOS_DEMO, DATA_BASE_TESTE);
    expect(res.disponivel).toBe(true);
    expect(res.pedidosAtivos).toBe(2);
    expect(res.limiteMaximo).toBe(5);
  });

  it('deve bloquear data que já atingiu o limite de 5 encomendas', () => {
    const dataLotada = formatDateToYMD(calcularDataMinimaAntecedencia(5, DATA_BASE_TESTE));
    const res = verificarDisponibilidadeData(dataLotada, PEDIDOS_DEMO, DATA_BASE_TESTE);
    expect(res.disponivel).toBe(false);
    expect(res.pedidosAtivos).toBe(5);
    expect(res.motivo).toContain('Data lotada');
  });

  it('deve liberar vaga se um dos 5 pedidos da data estiver cancelado', () => {
    const dataLotada = formatDateToYMD(calcularDataMinimaAntecedencia(5, DATA_BASE_TESTE));
    const pedidosComCancelado: Order[] = PEDIDOS_DEMO.map((o) =>
      o.id === '#LF-2026-1017' ? { ...o, status: 'Cancelado' } : o
    );
    const res = verificarDisponibilidadeData(dataLotada, pedidosComCancelado, DATA_BASE_TESTE);
    expect(res.disponivel).toBe(true);
    expect(res.pedidosAtivos).toBe(4);
  });
});

describe('Autenticação e Validação de Cadastro', () => {
  it('deve autenticar corretamente a conta administrativa da confeitaria', () => {
    expect(autenticarAdmin('admin@laineefabiola.com.br', 'confeitaria2026')).toBe(true);
    expect(autenticarAdmin('ADMIN@LAINEEFABIOLA.COM.BR', 'confeitaria2026')).toBe(true);
    expect(autenticarAdmin('admin@laineefabiola.com.br', 'senhaerrada')).toBe(false);
  });

  it('deve validar campos obrigatórios ao cadastrar um novo cliente', () => {
    const invalido = validarDadosCadastro({
      nome: '',
      telefone: '(35) 99999-8888',
      email: 'cliente@email.com',
      senha: '1234',
    });
    expect(invalido.valido).toBe(false);

    const senhaCurta = validarDadosCadastro({
      nome: 'Maria Silva',
      telefone: '(35) 99999-8888',
      email: 'maria@email.com',
      senha: '12',
    });
    expect(senhaCurta.valido).toBe(false);

    const valido = validarDadosCadastro({
      nome: 'Maria Silva',
      telefone: '(35) 99999-8888',
      email: 'maria@email.com',
      senha: '1234',
    });
    expect(valido.valido).toBe(true);
  });
});

describe('Protocolo, WhatsApp e Catálogo do MVP', () => {
  it('deve gerar número de protocolo no padrão #LF-2026-XXXX', () => {
    const protocolo = gerarNumeroProtocolo();
    expect(protocolo).toMatch(/^#LF-2026-\d{4}$/);
  });

  it('deve montar o link do WhatsApp com dados do cliente, protocolo e itens', () => {
    const pedido = PEDIDOS_DEMO[0];
    const link = gerarLinkWhatsApp(pedido, '5535999998888');
    expect(link.startsWith('https://wa.me/5535999998888?text=')).toBe(true);

    const textoDecodificado = decodeURIComponent(link.split('?text=')[1]);
    expect(textoDecodificado).toContain(pedido.id);
    expect(textoDecodificado).toContain(pedido.cliente.nome);
    expect(textoDecodificado).toContain('Bolo Clássico de Aniversário');
    expect(textoDecodificado).toContain('165,00');
  });

  it('deve manter as 3 categorias e calcular corretamente o preço personalizado', () => {
    const categorias = new Set(INITIAL_PRODUCTS.map((p) => p.categoria));
    expect(categorias.has('Bolos de Festa')).toBe(true);
    expect(categorias.has('Doces Finos')).toBe(true);
    expect(categorias.has('Tortas')).toBe(true);

    const bolo = INITIAL_PRODUCTS[0];
    const precoCalculado = calcularPrecoPersonalizado(bolo.precoBase, {
      tamanho: bolo.tamanhos?.[1],
      massa: bolo.massas?.[1],
      recheio: bolo.recheios?.[1],
      cobertura: bolo.coberturas?.[1],
    });

    // 85 (base) + 65 (Médio) + 6 (Chocolate) + 15 (Ninho c/ Morangos) + 16 (Ganache) = 187
    expect(precoCalculado).toBe(187);
  });
});
