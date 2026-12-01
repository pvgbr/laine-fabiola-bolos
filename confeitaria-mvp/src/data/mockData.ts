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
  // 1. BOLOS DE FESTA (5)
  {
    id: 'prod-1',
    nome: 'Bolo Clássico de Aniversário',
    categoria: 'Bolos de Festa',
    descricao: 'Bolo tradicional artesanal com duas camadas generosas de recheio e acabamento em chantininho ou ganache.',
    precoBase: 85.0,
    imagem: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80',
    personalizavel: true,
    destaque: true,
    ...DEFAULT_CUSTOMIZATION_OPTIONS,
  },
  {
    id: 'prod-2',
    nome: 'Naked Cake Rústico com Frutas Vermelhas',
    categoria: 'Bolos de Festa',
    descricao: 'Bolo espatulado com recheio à mostra e decoração fresca de morangos, amoras e framboesas.',
    precoBase: 110.0,
    imagem: 'https://plus.unsplash.com/premium_photo-1714146022660-d9c01e9e6c8c?q=80&w=800&auto=format&fit=crop',
    personalizavel: true,
    destaque: true,
    massas: [
      { nome: 'Pão de Ló de Baunilha', acrescimo: 0 },
      { nome: 'Nozes com Mel', acrescimo: 15 },
      { nome: 'Amêndoas Suave', acrescimo: 18 },
    ],
    recheios: [
      { nome: 'Ninho com Geleia de Frutas Vermelhas', acrescimo: 12 },
      { nome: 'Brigadeiro Branco com Morangos', acrescimo: 10 },
      { nome: 'Cream Cheese Frosting Artesanal', acrescimo: 18 },
    ],
    coberturas: [
      { nome: 'Frutas Frescas & Flores Comestíveis', acrescimo: 0 },
      { nome: 'Chantininho Rústico Semi-Naked', acrescimo: 10 },
    ],
    tamanhos: DEFAULT_CUSTOMIZATION_OPTIONS.tamanhos.slice(0, 3),
  },
  {
    id: 'prod-3',
    nome: 'Bolo Vulcão Trufado de Chocolate',
    categoria: 'Bolos de Festa',
    descricao: 'Bolo caseiro fofinho com centro generoso de calda trufada que escorre ao cortar.',
    precoBase: 75.0,
    imagem: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSoBn80dFTJkTZQOFK_QNIYYDIsrKu2ux2k1yJqBnqXaSVGESs2wZFdUIg&s=10',
    personalizavel: true,
    massas: [
      { nome: 'Chocolate Fofinho 50%', acrescimo: 0 },
      { nome: 'Cenoura Tradicional', acrescimo: 0 },
      { nome: 'Baunilha Mesclado', acrescimo: 5 },
    ],
    recheios: [
      { nome: 'Calda Vulcão de Brigadeiro Tradicional', acrescimo: 0 },
      { nome: 'Vulcão Meio Amargo com Ninho', acrescimo: 10 },
      { nome: 'Vulcão de Nutella Pura', acrescimo: 35 },
    ],
    coberturas: [
      { nome: 'Granulado de Chocolate Nobre Belga', acrescimo: 0 },
      { nome: 'Morangos Selecionados no Topo', acrescimo: 15 },
    ],
    tamanhos: [
      { nome: 'Padrão (1,8 kg)', fatias: '14 a 18 fatias', acrescimo: 0 },
      { nome: 'Família (2,8 kg)', fatias: '25 fatias', acrescimo: 45 },
    ],
  },
  {
    id: 'prod-8',
    nome: 'Bolo Red Velvet com Cream Cheese',
    categoria: 'Bolos de Festa',
    descricao: 'Massa vermelha aveludada de cacau suave combinada com creme leve de cream cheese e baunilha.',
    precoBase: 115.0,
    imagem: 'https://images.unsplash.com/photo-1586788680434-30d324b2d46f?auto=format&fit=crop&w=800&q=80',
    personalizavel: true,
    destaque: true,
    massas: [
      { nome: 'Red Velvet Aveludado', acrescimo: 0 },
      { nome: 'Red Velvet com Gotas Brancas', acrescimo: 10 },
    ],
    recheios: [
      { nome: 'Cream Cheese Tradicional', acrescimo: 0 },
      { nome: 'Cream Cheese com Frutas Vermelhas', acrescimo: 16 },
      { nome: 'Brigadeiro Branco & Limão Siciliano', acrescimo: 12 },
    ],
    coberturas: [
      { nome: 'Espatulado de Cream Cheese', acrescimo: 0 },
      { nome: 'Buttercream Suíço & Farelo Velvet', acrescimo: 14 },
    ],
    tamanhos: DEFAULT_CUSTOMIZATION_OPTIONS.tamanhos.slice(0, 3),
  },
  {
    id: 'prod-9',
    nome: 'Bolo Pistache & Framboesa Gourmet',
    categoria: 'Bolos de Festa',
    descricao: 'Receita autoral com pasta pura de pistache torrado, framboesas frescas selecionadas e creme leve.',
    precoBase: 135.0,
    imagem: 'https://images.unsplash.com/photo-1565958011703-44f9829ba187?auto=format&fit=crop&w=800&q=80',
    personalizavel: true,
    massas: [
      { nome: 'Massa Amanteigada de Baunilha', acrescimo: 0 },
      { nome: 'Massa de Pistache Selecionado', acrescimo: 18 },
    ],
    recheios: [
      { nome: 'Brigadeiro de Pistache com Framboesa', acrescimo: 0 },
      { nome: 'Ganache Branca com Pistache Crocante', acrescimo: 15 },
    ],
    coberturas: [
      { nome: 'Ganache Branca & Pistache Triturado', acrescimo: 0 },
      { nome: 'Chantininho & Framboesas Frescas', acrescimo: 12 },
    ],
    tamanhos: DEFAULT_CUSTOMIZATION_OPTIONS.tamanhos.slice(0, 3),
  },

  // 2. DOCES FINOS (4)
  {
    id: 'prod-4',
    nome: 'Cento de Brigadeiros Gourmet Sortidos',
    categoria: 'Doces Finos',
    descricao: 'Caixa com 100 doces finos artesanais: Brigadeiro Belga, Ninho com Nutella, Churros e Pistache.',
    precoBase: 130.0,
    imagem: 'https://images.unsplash.com/photo-1702982841001-f65535a5a40b?q=80&w=800&auto=format&fit=crop',
    personalizavel: false,
    destaque: true,
  },
  {
    id: 'prod-5',
    nome: 'Mini Tarteletes de Frutas Tropicais',
    categoria: 'Doces Finos',
    descricao: 'Cento de mini tortinhas com massa crocante sablée, creme de confeiteiro e frutas frescas da estação.',
    precoBase: 140.0,
    imagem: 'https://images.unsplash.com/photo-1561339405-e1dd0d129449?q=80&w=800&auto=format&fit=crop',
    personalizavel: false,
  },
  {
    id: 'prod-10',
    nome: 'Caixa de Trufas & Bombons Belgas (50 un.)',
    categoria: 'Doces Finos',
    descricao: 'Seleção fina para eventos: 50 trufas e bombons artesanais banhados em chocolate belga meio amargo.',
    precoBase: 125.0,
    imagem: 'https://images.unsplash.com/photo-1549007994-cb92caebd54b?auto=format&fit=crop&w=800&q=80',
    personalizavel: false,
  },
  {
    id: 'prod-11',
    nome: 'Doces Finos & Macarons para Festas (50 un.)',
    categoria: 'Doces Finos',
    descricao: 'Caixa com 50 unidades de macarons franceses e doces finos recheados com ganache de frutas e doce de leite.',
    precoBase: 145.0,
    imagem: 'https://images.unsplash.com/photo-1569864358642-9d1684040f43?auto=format&fit=crop&w=800&q=80',
    personalizavel: false,
  },

  // 3. TORTAS (4)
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
    descricao: 'Autêntica receita nova-iorquina com cream cheese selecionado e redução artesanal de amoras silvestres.',
    precoBase: 105.0,
    imagem: 'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&w=800&q=80',
    personalizavel: false,
    destaque: true,
  },
  {
    id: 'prod-12',
    nome: 'Torta Cremosa de Café & Cacau (Tiramisù)',
    categoria: 'Tortas',
    descricao: 'Camadas suaves de creme de mascarpone artesanal, biscoito embebido em café expresso e cacau puro polvilhado.',
    precoBase: 98.0,
    imagem: 'https://images.unsplash.com/photo-1571115177098-24ec42ed204d?auto=format&fit=crop&w=800&q=80',
    personalizavel: false,
  },
  {
    id: 'prod-13',
    nome: 'Torta de Limão Siciliano com Merengue',
    categoria: 'Tortas',
    descricao: 'Creme cítrico equilibrado feito com limão siciliano fresco e cobertura de merengue suíço maçaricado.',
    precoBase: 88.0,
    imagem: 'https://images.unsplash.com/photo-1519915028121-7d3463d20b13?auto=format&fit=crop&w=800&q=80',
    personalizavel: false,
  },

  // 4. KITS FESTA (3)
  {
    id: 'prod-14',
    nome: 'Kit Festa Intimista (Bolo 1,5kg + 30 Doces)',
    categoria: 'Kits Festa',
    descricao: 'Combo pensado para comemorações em casa: 1 bolo personalizado de 12 a 15 fatias + 30 brigadeiros gourmet.',
    precoBase: 175.0,
    imagem: 'https://images.unsplash.com/photo-1588195538326-c5b1e9f80a1b?auto=format&fit=crop&w=800&q=80',
    personalizavel: true,
    destaque: true,
    massas: DEFAULT_CUSTOMIZATION_OPTIONS.massas,
    recheios: DEFAULT_CUSTOMIZATION_OPTIONS.recheios,
    coberturas: DEFAULT_CUSTOMIZATION_OPTIONS.coberturas.slice(0, 3),
    tamanhos: [
      { nome: 'Kit Intimista (Bolo 1,5 kg + 30 doces)', fatias: '12 a 15 pessoas', acrescimo: 0 },
      { nome: 'Kit Intimista Plus (Bolo 2,0 kg + 50 doces)', fatias: '20 pessoas', acrescimo: 55 },
    ],
  },
  {
    id: 'prod-15',
    nome: 'Kit Celebração Família (Bolo 2,5kg + 50 Doces)',
    categoria: 'Kits Festa',
    descricao: 'Ideal para reuniões de família: 1 bolo médio personalizado + 50 doces finos sortidos + 1 torta de sobremesa.',
    precoBase: 295.0,
    imagem: 'https://images.unsplash.com/photo-1464349095431-e9a21285b5f3?auto=format&fit=crop&w=800&q=80',
    personalizavel: true,
    massas: DEFAULT_CUSTOMIZATION_OPTIONS.massas,
    recheios: DEFAULT_CUSTOMIZATION_OPTIONS.recheios,
    coberturas: DEFAULT_CUSTOMIZATION_OPTIONS.coberturas,
    tamanhos: [
      { nome: 'Kit Família (2,5 kg + 50 doces + torta)', fatias: '25 pessoas', acrescimo: 0 },
      { nome: 'Kit Família Ampliado (3,0 kg + 80 doces + torta)', fatias: '32 pessoas', acrescimo: 75 },
    ],
  },
  {
    id: 'prod-16',
    nome: 'Kit Mesa Completa (Bolo 3,5kg + 100 Doces)',
    categoria: 'Kits Festa',
    descricao: 'Pacote completo para festas e aniversários: bolo grande personalizado + cento completo de brigadeiros gourmet.',
    precoBase: 390.0,
    imagem: 'https://plus.unsplash.com/premium_photo-1681826507324-0b3c43928753?q=80&w=800&auto=format&fit=crop',
    personalizavel: true,
    massas: DEFAULT_CUSTOMIZATION_OPTIONS.massas,
    recheios: DEFAULT_CUSTOMIZATION_OPTIONS.recheios,
    coberturas: DEFAULT_CUSTOMIZATION_OPTIONS.coberturas,
    tamanhos: [
      { nome: 'Kit Mesa Completa (3,5 kg + 100 doces)', fatias: '35 a 40 pessoas', acrescimo: 0 },
      { nome: 'Kit Festa Imperial (5,0 kg + 150 doces)', fatias: '55 pessoas', acrescimo: 140 },
    ],
  },
];

export function createInitialOrders(baseDate?: Date): Order[] {
  const dataAberta = formatDateToYMD(calcularDataMinimaAntecedencia(3, baseDate));
  const dataLotada = formatDateToYMD(calcularDataMinimaAntecedencia(5, baseDate));
  const dataHoje = formatDateToYMD(baseDate || new Date());

  const p0 = INITIAL_PRODUCTS[0];
  const p1 = INITIAL_PRODUCTS[1];
  const p4 = INITIAL_PRODUCTS[5]; // Brigadeiros
  const p5 = INITIAL_PRODUCTS[6]; // Mini Tarteletes
  const p6 = INITIAL_PRODUCTS[9]; // Torta Holandesa
  const p7 = INITIAL_PRODUCTS[10]; // Cheesecake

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
          produto: p0,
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
          produto: p6,
          precoUnitario: 95.0,
          quantidade: 1,
        },
        {
          id: 'item-103',
          produto: p4,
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
      itens: [{ id: 'item-104', produto: p1, precoUnitario: 180.0, quantidade: 1 }],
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
      itens: [{ id: 'item-105', produto: p6, precoUnitario: 95.0, quantidade: 1 }],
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
      itens: [{ id: 'item-106', produto: p0, precoUnitario: 170.0, quantidade: 1 }],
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
      itens: [{ id: 'item-107', produto: p5, precoUnitario: 140.0, quantidade: 1 }],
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
      itens: [{ id: 'item-108', produto: p7, precoUnitario: 105.0, quantidade: 1 }],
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
