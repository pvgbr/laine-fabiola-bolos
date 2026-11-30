import React from 'react';
import { Sparkles, ShoppingBag, SlidersHorizontal, Star } from 'lucide-react';
import { Product } from '../types';

interface ProductCardProps {
  product: Product;
  onOpenCustomizer: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80';

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onOpenCustomizer,
  onQuickAdd,
}) => {
  return (
    <div className="bg-white rounded-2xl overflow-hidden border border-[#EADFCF] shadow-xs hover:shadow-md hover:border-[#D8BEA7] transition-all duration-300 flex flex-col group">
      {/* Imagem do Produto */}
      <div className="relative aspect-4/3 overflow-hidden bg-[#F4ECE1]">
        <img
          src={product.imagem}
          alt={product.nome}
          onError={(e) => {
            const target = e.currentTarget;
            if (target.src !== FALLBACK_IMAGE) {
              target.src = FALLBACK_IMAGE;
            }
          }}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
        />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <span className="bg-white/95 backdrop-blur-xs px-2.5 py-1 rounded-full text-[11px] font-semibold text-[#6E5D53] border border-[#EADFCF] shadow-xs">
            {product.categoria}
          </span>
          {product.destaque && (
            <span className="bg-amber-100/95 text-amber-900 px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 border border-amber-200 shadow-xs">
              <Star className="w-3 h-3 fill-amber-500 text-amber-600" />
              <span>Mais Pedido</span>
            </span>
          )}
        </div>

        {product.personalizavel && (
          <div className="absolute top-3 right-3 bg-[#A8532B] text-white px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 shadow-xs">
            <Sparkles className="w-3 h-3" />
            <span>Personalizável</span>
          </div>
        )}
      </div>

      {/* Detalhes do Produto */}
      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          <h3 className="font-serif text-lg font-bold text-[#2C221E] group-hover:text-[#A8532B] transition-colors leading-snug">
            {product.nome}
          </h3>
          <p className="mt-1.5 text-xs text-[#7A695F] line-clamp-2 leading-relaxed">
            {product.descricao}
          </p>
        </div>

        <div className="mt-5 pt-4 border-t border-[#F2EAE0] flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-bold tracking-wider text-[#A8795A] block">
              {product.personalizavel ? 'A partir de' : 'Valor'}
            </span>
            <span className="font-serif text-xl font-bold text-[#2C221E]">
              R$ {product.precoBase.toFixed(2).replace('.', ',')}
            </span>
          </div>

          {product.personalizavel ? (
            <button
              onClick={() => onOpenCustomizer(product)}
              className="px-3.5 py-2 bg-[#A8532B] hover:bg-[#8F431E] text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-1.5 transition-colors"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Personalizar</span>
            </button>
          ) : (
            <button
              onClick={() => onQuickAdd(product)}
              className="px-3.5 py-2 bg-[#2C221E] hover:bg-[#3D302A] text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-1.5 transition-colors"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Adicionar</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
