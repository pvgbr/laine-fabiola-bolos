import { Product, Order, UserSession, RegisteredAccount } from '../types';
import { calcularDataMinimaAntecedencia, formatDateToYMD } from '../utils/businessRules';

export const DEFAULT_CUSTOMIZATION_OPTIONS = {
  massas: [
    { nome: 'Pão de Ló de Baunilha Tradicional', acrescimo: 0 },
    { nome: 'Chocolate 50% Cacau', acrescimo: 6 },
    { nome: 'Red Velvet Aveludado', acrescimo: 12 },
    { nome: 'Cenoura com Gotas de Chocolate', acrescimo: 8 },
  ],
  recheios: [
    { nome: 'Brigadeiro Belga Cremoso', acrescimo: 0 },
    { nome: 'Ninho com Morangos Frescos', acrescimo: 15 },
    { nome: 'Doce de Leite com Nozes Picadas', acrescimo: 18 },
    { nome: 'Quatro Leites Suave', acrescimo: 10 },
    { nome: 'Mousse de Maracujá Trufado', acrescimo: 14 },
  ],
  coberturas: [
    { nome: 'Chantininho Estilizado', acrescimo: 0 },
    { nome: 'Ganache de Chocolate Nobre', acrescimo: 16 },
    { nome: 'Buttercream Suíço', acrescimo: 18 },
    { nome: 'Raspas de Chocolate & Frutas', acrescimo: 20 },
  ],
  tamanhos: [
    { nome: 'Pequeno (1,5 kg)', fatias: '12 a 15 fatias', acrescimo: 0 },
    { nome: 'Médio (2,5 kg)', fatias: '22 a 25 fatias', acrescimo: 65 },
    { nome: 'Grande (3,5 kg)', fatias: '32 a 35 fatias', acrescimo: 130 },
    { nome: 'Festa Especial (5,0 kg)', fatias: 'Aprox. 50 fatias', acrescimo: 230 },
  ],
};

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'prod-1',
    nome: 'Bolo Clássico de Aniversário',
    categoria: 'Bolos de Festa',
    descricao: 'Bolo tradicional artesanal com recheios nobres e acabamento impecável em chantininho ou ganache.',
    precoBase: 85.0,
    imagem: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80',
    personalizavel: true,
    massas: [
      { nome: 'Pão de Ló de Baunilha Tradicional', acrescimo: 0 },
      { nome: 'Chocolate 50% Cacau', acrescimo: 6 },
      { nome: 'Red Velvet Aveludado', acrescimo: 12 },
      { nome: 'Cenoura com Gotas de Chocolate', acrescimo: 8 },
    ],
    recheios: [
      { nome: 'Brigadeiro Belga Cremoso', acrescimo: 0 },
      { nome: 'Ninho com Morangos Frescos', acrescimo: 15 },
      { nome: 'Doce de Leite com Nozes Picadas', acrescimo: 18 },
      { nome: 'Quatro Leites Suave', acrescimo: 10 },
      { nome: 'Mousse de Maracujá Trufado', acrescimo: 14 },
    ],
    coberturas: [
      { nome: 'Chantininho Estilizado', acrescimo: 0 },
      { nome: 'Ganache de Chocolate Nobre', acrescimo: 16 },
      { nome: 'Buttercream Suíço', acrescimo: 18 },
      { nome: 'Raspas de Chocolate & Frutas', acrescimo: 20 },
    ],
    tamanhos: [
      { nome: 'Pequeno (1,5 kg)', fatias: '12 a 15 fatias', acrescimo: 0 },
      { nome: 'Médio (2,5 kg)', fatias: '22 a 25 fatias', acrescimo: 65 },
      { nome: 'Grande (3,5 kg)', fatias: '32 a 35 fatias', acrescimo: 130 },
      { nome: 'Festa Especial (5,0 kg)', fatias: 'Aprox. 50 fatias', acrescimo: 230 },
    ],
  },
  {
    id: 'prod-2',
    nome: 'Naked Cake Rústico com Frutas Vermelhas',
    categoria: 'Bolos de Festa',
    descricao: 'Bolo com visual rústico elegante, recheio à mostra e decoração abundante de morangos, amoras e mirtilos.',
    precoBase: 110.0,
    imagem: 'https://plus.unsplash.com/premium_photo-1714146022660-d9c01e9e6c8c?q=80&w=688&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    personalizavel: true,
    massas: [
      { nome: 'Pão de Ló de Baunilha', acrescimo: 0 },
      { nome: 'Red Velvet', acrescimo: 10 },
      { nome: 'Cacau 70%', acrescimo: 8 },
    ],
    recheios: [
      { nome: 'Ninho com Geleia Artesanal de Frutas Vermelhas', acrescimo: 0 },
      { nome: 'Quatro Leites com Pedaços de Morango', acrescimo: 12 },
      { nome: 'Creme Patissière com Frutas', acrescimo: 15 },
    ],
    coberturas: [
      { nome: 'Açúcar de Confeiteiro & Frutas Nobres', acrescimo: 0 },
      { nome: 'Gotejamento de Chocolate Branco (Drip)', acrescimo: 15 },
    ],
    tamanhos: [
      { nome: 'Pequeno (1,5 kg)', fatias: '12 a 15 fatias', acrescimo: 0 },
      { nome: 'Médio (2,5 kg)', fatias: '22 a 25 fatias', acrescimo: 70 },
      { nome: 'Grande (3,5 kg)', fatias: '32 a 35 fatias', acrescimo: 140 },
    ],
  },
  {
    id: 'prod-3',
    nome: 'Bolo Vulcão Trufado de Chocolate',
    categoria: 'Bolos de Festa',
    descricao: 'Bolo caseiro fofinho com centro generoso que escorre cobertura trufada quente ou fria ao cortar.',
    precoBase: 75.0,
    imagem: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSoBn80dFTJkTZQOFK_QNIYYDIsrKu2ux2k1yJqBnqXaSVGESs2wZFdUIg&s=10',
    personalizavel: true,
    massas: [
      { nome: 'Chocolate Fofinho', acrescimo: 0 },
      { nome: 'Cenoura Tradicional', acrescimo: 0 },
      { nome: 'Mármore (Baunilha & Chocolate)', acrescimo: 5 },
    ],
    recheios: [
      { nome: 'Calda Vulcão de Brigadeiro Tradicional', acrescimo: 0 },
      { nome: 'Vulcão Meio Amargo com Ninho', acrescimo: 10 },
      { nome: 'Vulcão de Nutella Pura', acrescimo: 35 },
    ],
    coberturas: [
      { nome: 'Granulado de Chocolate Nobre Belga', acrescimo: 0 },
      { nome: 'Morangos Frescos no Topo', acrescimo: 15 },
    ],
    tamanhos: [
      { nome: 'Tamanho Padrão (1,8 kg)', fatias: '15 a 18 fatias', acrescimo: 0 },
      { nome: 'Tamanho Família (2,8 kg)', fatias: '25 a 30 fatias', acrescimo: 55 },
    ],
  },
  {
    id: 'prod-4',
    nome: 'Cento de Brigadeiros Gourmet Sortidos',
    categoria: 'Doces Finos',
    descricao: 'Caixa especial com 100 doces finos: Brigadeiro Belga, Ninho com Nutella, Churros com Doce de Leite e Pistache.',
    precoBase: 130.0,
    imagem: 'https://images.unsplash.com/photo-1702982841001-f65535a5a40b?q=80&w=687&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    personalizavel: false,
  },
  {
    id: 'prod-5',
    nome: 'Mini Tarteletes de Frutas Tropicais',
    categoria: 'Doces Finos',
    descricao: 'Cento de mini tortinhas com massa crocante sablée, creme de confeiteiro e frutas frescas da estação.',
    precoBase: 140.0,
    imagem: 'https://images.unsplash.com/photo-1561339405-e1dd0d129449?q=80&w=1074&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    personalizavel: false,
  },
  {
    id: 'prod-6',
    nome: 'Torta Holandesa Tradicional',
    categoria: 'Tortas',
    descricao: 'Creme holandês leve e aerado, biscoito calipso na borda, base crocante e cobertura espelhada de ganache.',
    precoBase: 95.0,
    imagem: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSaJyDv_0RlBBEduc3wy_UBcQ8_IzN8Cav-NYutE8j1USgBegkAhcyJJYI2&s=10',
    personalizavel: false,
  },
  {
    id: 'prod-7',
    nome: 'Cheesecake New York com Calda de Amora',
    categoria: 'Tortas',
    descricao: 'Autêntica receita nova-iorquina com cream cheese selecionado, assado lentamente e coberto com redução artesanal de amoras silvestres.',
    precoBase: 105.0,
    imagem: 'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&w=800&q=80',
    personalizavel: false,
  },
];

/**
 * Gera pedidos iniciais com datas futuras dinâmicas a partir da data base:
 * - Primeira data válida (+3 dias úteis): 2 pedidos ativos (3 vagas livres)
 * - Data seguinte (+5 dias úteis): 5 pedidos ativos (dia lotado para demonstração)
 */
export function createInitialOrders(baseDate: Date = new Date()): Order[] {
  const dataAberta = formatDateToYMD(calcularDataMinimaAntecedencia(3, baseDate));
  const dataLotada = formatDateToYMD(calcularDataMinimaAntecedencia(5, baseDate));
  const dataHoje = formatDateToYMD(baseDate);

  return [
    {
      id: '#LF-2026-1011',
      dataCriacao: `${dataHoje} 14:20`,
      dataEntrega: dataAberta,
      turno: 'Manhã (09h às 12h)',
      cliente: {
        nome: 'Juliana Costa',
        telefone: '(35) 99821-4433',
        email: 'juliana.costa@email.com',
        endereco: 'Rua Coronel Rennó, 142 - Centro, Itajubá - MG',
        retiradaNaLoja: false,
      },
      itens: [
        {
          id: 'item-101',
          produto: INITIAL_PRODUCTS[0],
          personalizacao: {
            massa: { nome: 'Pão de Ló de Baunilha Tradicional', acrescimo: 0 },
            recheio: { nome: 'Ninho com Morangos Frescos', acrescimo: 15 },
            cobertura: { nome: 'Chantininho Estilizado', acrescimo: 0 },
            tamanho: { nome: 'Médio (2,5 kg)', fatias: '22 a 25 fatias', acrescimo: 65 },
            observacao: 'Escrever "Parabéns Sofia 5 Anos" em dourado.',
          },
          precoUnitario: 165.0,
          quantidade: 1,
        },
      ],
      valorTotal: 165.0,
      status: 'Em produção',
      consentimentoLGPD: true,
    },
    {
      id: '#LF-2026-1012',
      dataCriacao: `${dataHoje} 17:45`,
      dataEntrega: dataAberta,
      turno: 'Tarde (14h às 18h)',
      cliente: {
        nome: 'Paulo Vinícius',
        telefone: '(35) 99765-4321',
        email: 'paulo.vinicius@unifei.edu.br',
        endereco: 'Campus Universitário UNIFEI, Av. BPS 1303, Itajubá - MG',
        retiradaNaLoja: true,
      },
      itens: [
        {
          id: 'item-102',
          produto: INITIAL_PRODUCTS[5],
          precoUnitario: 95.0,
          quantidade: 1,
        },
        {
          id: 'item-103',
          produto: INITIAL_PRODUCTS[3],
          precoUnitario: 130.0,
          quantidade: 1,
        },
      ],
      valorTotal: 225.0,
      status: 'Recebido',
      consentimentoLGPD: true,
    },
    {
      id: '#LF-2026-1013',
      dataCriacao: `${dataHoje} 09:10`,
      dataEntrega: dataLotada,
      turno: 'Manhã (09h às 12h)',
      cliente: {
        nome: 'Ana Beatriz Souza',
        telefone: '(35) 99122-3344',
        email: 'anabeatriz@email.com',
        endereco: 'Rua Cel. Carneiro Júnior, 88',
        retiradaNaLoja: true,
      },
      itens: [{ id: 'item-104', produto: INITIAL_PRODUCTS[1], precoUnitario: 180.0, quantidade: 1 }],
      valorTotal: 180.0,
      status: 'Recebido',
      consentimentoLGPD: true,
    },
    {
      id: '#LF-2026-1014',
      dataCriacao: `${dataHoje} 10:15`,
      dataEntrega: dataLotada,
      turno: 'Manhã (09h às 12h)',
      cliente: {
        nome: 'Roberto Antunes',
        telefone: '(35) 98833-2211',
        email: 'roberto.antunes@email.com',
        endereco: 'Rua São Judas Tadeu, 45',
        retiradaNaLoja: false,
      },
      itens: [{ id: 'item-105', produto: INITIAL_PRODUCTS[5], precoUnitario: 95.0, quantidade: 1 }],
      valorTotal: 95.0,
      status: 'Recebido',
      consentimentoLGPD: true,
    },
    {
      id: '#LF-2026-1015',
      dataCriacao: `${dataHoje} 11:30`,
      dataEntrega: dataLotada,
      turno: 'Tarde (14h às 18h)',
      cliente: {
        nome: 'Mariana Duarte',
        telefone: '(35) 99944-5566',
        email: 'mariana.duarte@email.com',
        endereco: 'Rua Santos Dumont, 210',
        retiradaNaLoja: true,
      },
      itens: [{ id: 'item-106', produto: INITIAL_PRODUCTS[0], precoUnitario: 170.0, quantidade: 1 }],
      valorTotal: 170.0,
      status: 'Pronto para retirada',
      consentimentoLGPD: true,
    },
    {
      id: '#LF-2026-1016',
      dataCriacao: `${dataHoje} 13:00`,
      dataEntrega: dataLotada,
      turno: 'Tarde (14h às 18h)',
      cliente: {
        nome: 'Fernando Lima',
        telefone: '(35) 99233-4455',
        email: 'fernando.lima@email.com',
        endereco: 'Av. Paulo Chiaradia, 500',
        retiradaNaLoja: false,
      },
      itens: [{ id: 'item-107', produto: INITIAL_PRODUCTS[4], precoUnitario: 140.0, quantidade: 1 }],
      valorTotal: 140.0,
      status: 'Em produção',
      consentimentoLGPD: true,
    },
    {
      id: '#LF-2026-1017',
      dataCriacao: `${dataHoje} 14:10`,
      dataEntrega: dataLotada,
      turno: 'Tarde (14h às 18h)',
      cliente: {
        nome: 'Patrícia Ribeiro',
        telefone: '(35) 99877-6655',
        email: 'patricia.ribeiro@email.com',
        endereco: 'Rua Silvestre Ferraz, 33',
        retiradaNaLoja: true,
      },
      itens: [{ id: 'item-108', produto: INITIAL_PRODUCTS[6], precoUnitario: 105.0, quantidade: 1 }],
      valorTotal: 105.0,
      status: 'Recebido',
      consentimentoLGPD: true,
    },
  ];
}

export const INITIAL_ORDERS: Order[] = createInitialOrders();

export const INITIAL_ACCOUNTS: RegisteredAccount[] = [
  {
    nome: 'Paulo Vinícius',
    email: 'paulo.vinicius@unifei.edu.br',
    telefone: '(35) 99765-4321',
    endereco: 'Campus Universitário UNIFEI, Av. BPS 1303, Itajubá - MG',
    senha: '123456',
    role: 'cliente',
  },
  {
    nome: 'Laine & Fabíola (Confeiteiras)',
    email: 'admin@laineefabiola.com.br',
    telefone: '(35) 99999-8888',
    endereco: 'Rua Cel. Rennó, 142 - Centro, Itajubá - MG',
    senha: 'confeitaria2026',
    role: 'admin',
  },
];

export const INITIAL_USER: UserSession = {
  nome: 'Paulo Vinícius',
  email: 'paulo.vinicius@unifei.edu.br',
  telefone: '(35) 99765-4321',
  endereco: 'Campus Universitário UNIFEI, Av. BPS 1303, Itajubá - MG',
  role: 'cliente',
  autenticado: true,
};
