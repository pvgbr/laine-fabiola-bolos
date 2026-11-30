import React from 'react';
import { ShoppingBag, Cake, User, ShieldCheck, Search, LogIn } from 'lucide-react';
import { Category, UserSession } from '../types';

interface NavbarProps {
  currentCategory: Category;
  onSelectCategory: (cat: Category) => void;
  cartCount: number;
  onOpenCart: () => void;
  onOpenProfile: () => void;
  onOpenAuth: () => void;
  user: UserSession;
  isAdminView: boolean;
  isAdminAuthenticated: boolean;
  onToggleAdminView: () => void;
  onOpenSearchProtocol: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentCategory,
  onSelectCategory,
  cartCount,
  onOpenCart,
  onOpenProfile,
  onOpenAuth,
  user,
  isAdminView,
  isAdminAuthenticated,
  onToggleAdminView,
  onOpenSearchProtocol,
}) => {
  const categories: Category[] = ['Todos', 'Bolos de Festa', 'Doces Finos', 'Tortas', 'Kits Festa'];
  const firstName = user.nome ? user.nome.split(' ')[0] : 'Perfil';

  return (
    <header className="sticky top-0 z-40 bg-[#FAF7F2]/95 backdrop-blur-md border-b border-[#EADFCF] transition-all">
      {/* Faixa superior sutil */}
      <div className="bg-[#5C3421] text-[#FDF8F3] text-xs py-1.5 px-4 text-center font-medium tracking-wide">
        Ateliê de Bolos &amp; Doces Artesanais • Encomendas com no mínimo 3 dias úteis de antecedência
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo e Nome do Ateliê */}
          <div
            className="flex items-center gap-3 cursor-pointer group shrink-0"
            onClick={() => {
              if (isAdminView) onToggleAdminView();
              onSelectCategory('Todos');
            }}
          >
            <div className="w-11 h-11 rounded-2xl bg-[#A8532B] flex items-center justify-center text-white shadow-sm shadow-[#A8532B]/30 group-hover:scale-105 transition-transform shrink-0">
              <Cake className="w-6 h-6 stroke-[1.8]" />
            </div>
            <div className="whitespace-nowrap">
              <span className="font-serif text-xl lg:text-2xl font-bold tracking-tight text-[#2C221E] group-hover:text-[#A8532B] transition-colors leading-none block">
                Laine &amp; Fabíola
              </span>
              <p className="text-[10px] lg:text-[11px] text-[#8C6D58] font-medium tracking-widest uppercase mt-1">
                Confeitaria Artesanal
              </p>
            </div>
          </div>

          {/* Categorias Centrais (modo loja) */}
          {!isAdminView && (
            <nav className="hidden lg:flex items-center gap-1 bg-[#F0E6D8] p-1 rounded-full border border-[#E3D4C1] shrink-0">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => onSelectCategory(cat)}
                  className={`whitespace-nowrap px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                    currentCategory === cat
                      ? 'bg-[#A8532B] text-white shadow-xs'
                      : 'text-[#6E5D53] hover:text-[#2C221E] hover:bg-[#E7D9C6]/60'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </nav>
          )}

          {/* Ações da Direita */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={onOpenSearchProtocol}
              title="Acompanhar status do pedido"
              className="p-2.5 text-[#6E5D53] hover:text-[#A8532B] hover:bg-[#F0E6D8] rounded-xl transition-colors flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap"
            >
              <Search className="w-4 h-4" />
              <span className="hidden xl:inline">Acompanhar Pedido</span>
            </button>

            {user.autenticado ? (
              <button
                onClick={onOpenProfile}
                title="Meu perfil e histórico"
                className="p-2.5 text-[#6E5D53] hover:text-[#A8532B] hover:bg-[#F0E6D8] rounded-xl transition-colors flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap"
              >
                <User className="w-4 h-4 text-[#A8532B]" />
                <span className="hidden sm:inline">{firstName}</span>
              </button>
            ) : (
              <button
                onClick={onOpenAuth}
                title="Entrar ou criar conta"
                className="p-2.5 text-[#6E5D53] hover:text-[#A8532B] hover:bg-[#F0E6D8] rounded-xl transition-colors flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap"
              >
                <LogIn className="w-4 h-4" />
                <span className="hidden sm:inline">Entrar</span>
              </button>
            )}

            {!isAdminView && (
              <button
                onClick={onOpenCart}
                className="relative px-3.5 py-2 bg-[#F0E6D8] hover:bg-[#E7D9C6] text-[#4A3223] rounded-xl transition-colors flex items-center gap-2 text-xs font-bold whitespace-nowrap"
              >
                <ShoppingBag className="w-4 h-4 text-[#A8532B]" />
                <span className="hidden sm:inline">Carrinho</span>
                {cartCount > 0 && (
                  <span className="bg-[#A8532B] text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center">
                    {cartCount}
                  </span>
                )}
              </button>
            )}

            <button
              onClick={onToggleAdminView}
              className={`whitespace-nowrap flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all border ${
                isAdminView
                  ? 'bg-[#A8532B] text-white border-[#8C3F1B] shadow-xs'
                  : 'bg-[#2C221E] text-[#FAF7F2] hover:bg-[#3D302A] border-[#2C221E]'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#E6B17E]" />
              <span>
                {isAdminView ? 'Ver Loja' : isAdminAuthenticated ? 'Painel da Confeiteira' : 'Área da Confeiteira'}
              </span>
            </button>
          </div>
        </div>

        {/* Categorias no mobile/tablet */}
        {!isAdminView && (
          <div className="flex lg:hidden overflow-x-auto py-2.5 gap-2 border-t border-[#EADFCF] no-scrollbar">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => onSelectCategory(cat)}
                className={`whitespace-nowrap px-3.5 py-1.5 rounded-full text-xs font-medium transition-all ${
                  currentCategory === cat
                    ? 'bg-[#A8532B] text-white font-semibold'
                    : 'bg-[#F0E6D8] text-[#6E5D53]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </div>
    </header>
  );
};
