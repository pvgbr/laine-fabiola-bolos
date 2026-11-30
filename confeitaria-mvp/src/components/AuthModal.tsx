import React, { useState, useEffect } from 'react';
import { X, Lock, Mail, User, Phone, MapPin, ShieldCheck, AlertCircle, Sparkles } from 'lucide-react';
import { UserSession } from '../types';
import { validarDadosCadastro } from '../utils/businessRules';
import { api } from '../services/api';

export type AuthModalMode = 'login' | 'register' | 'admin';

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: AuthModalMode;
  onClose: () => void;
  onLoginSuccess: (user: UserSession, token: string) => void;
  onAdminLoginSuccess: (adminToken: string) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialMode = 'login',
  onClose,
  onLoginSuccess,
  onAdminLoginSuccess,
}) => {
  const [mode, setMode] = useState<AuthModalMode>(initialMode);
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [nome, setNome] = useState('');
  const [telefone, setTelefone] = useState('');
  const [endereco, setEndereco] = useState('');
  const [erro, setErro] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setErro('');
      setSenha('');
      if (initialMode === 'admin') {
        setEmail('');
      }
    }
  }, [isOpen, initialMode]);

  if (!isOpen) return null;

  const handleSubmitLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro('');
    setLoading(true);
    try {
      const res = await api.login({ email, senha, expectedRole: 'cliente' });
      onLoginSuccess(res.user, res.token);
      onClose();
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'E-mail ou senha incorretos.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro('');

    const validacao = validarDadosCadastro({ nome, email, telefone, senha });
    if (!validacao.valido) {
      setErro(validacao.erro || 'Verifique os campos obrigatórios.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.register({ nome, email, telefone, endereco, senha });
      onLoginSuccess(res.user, res.token);
      onClose();
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao realizar cadastro.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro('');
    setLoading(true);
    try {
      const res = await api.login({ email, senha, expectedRole: 'admin' });
      onAdminLoginSuccess(res.token);
      onClose();
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Credenciais administrativas inválidas.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoClient = async () => {
    setErro('');
    setLoading(true);
    try {
      const res = await api.login({
        email: 'paulo.vinicius@unifei.edu.br',
        senha: '123456',
        expectedRole: 'cliente',
      });
      onLoginSuccess(res.user, res.token);
      onClose();
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Falha ao entrar com conta demo.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoAdmin = async () => {
    setErro('');
    setLoading(true);
    try {
      const res = await api.login({
        email: 'admin@laineefabiola.com.br',
        senha: 'confeitaria2026',
        expectedRole: 'admin',
      });
      onAdminLoginSuccess(res.token);
      onClose();
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Falha ao entrar como confeiteira.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fade-in">
      <div className="bg-[#FAF7F2] rounded-2xl max-w-md w-full shadow-2xl border border-[#EADFCF] overflow-hidden">
        {/* Cabeçalho */}
        <div className="p-5 bg-white border-b border-[#EADFCF] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-xs ${mode === 'admin' ? 'bg-[#2C221E]' : 'bg-[#A8532B]'}`}>
              {mode === 'admin' ? <ShieldCheck className="w-5 h-5 text-[#E6B17E]" /> : <User className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="font-serif text-lg font-bold text-[#2C221E]">
                {mode === 'login' && 'Entrar na Minha Conta'}
                {mode === 'register' && 'Criar Conta no Ateliê'}
                {mode === 'admin' && 'Acesso da Confeiteira'}
              </h2>
              <p className="text-[11px] text-[#7A695F]">
                {mode === 'admin'
                  ? 'Área restrita para gestão da produção diária'
                  : 'Acompanhe seus pedidos e agilize novas encomendas'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-stone-400 hover:text-[#2C221E] hover:bg-[#F2EAE0] rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Abas */}
        <div className="px-5 pt-4 flex gap-1.5">
          <button
            type="button"
            onClick={() => { setMode('login'); setErro(''); }}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${
              mode === 'login' ? 'bg-[#A8532B] text-white shadow-2xs' : 'bg-white text-[#6E5D53] border border-[#EADFCF]'
            }`}
          >
            Entrar
          </button>
          <button
            type="button"
            onClick={() => { setMode('register'); setErro(''); }}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${
              mode === 'register' ? 'bg-[#A8532B] text-white shadow-2xs' : 'bg-white text-[#6E5D53] border border-[#EADFCF]'
            }`}
          >
            Criar Conta
          </button>
          <button
            type="button"
            onClick={() => { setMode('admin'); setErro(''); }}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${
              mode === 'admin' ? 'bg-[#2C221E] text-white shadow-2xs' : 'bg-white text-[#6E5D53] border border-[#EADFCF]'
            }`}
          >
            Confeiteira
          </button>
        </div>

        <div className="p-5">
          {erro && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2 text-xs text-rose-800">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{erro}</span>
            </div>
          )}

          {mode === 'login' && (
            <form onSubmit={handleSubmitLogin} className="space-y-3.5">
              <div>
                <label className="text-xs font-semibold text-[#2C221E] block mb-1">E-mail</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="seu.email@exemplo.com"
                    required
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#EADFCF] bg-white text-xs outline-hidden focus:border-[#A8532B]"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#2C221E] block mb-1">Senha</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
                  <input
                    type="password"
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                    placeholder="Sua senha"
                    required
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#EADFCF] bg-white text-xs outline-hidden focus:border-[#A8532B]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-[#A8532B] hover:bg-[#8F431E] disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-xs transition-colors"
              >
                {loading ? 'Validando...' : 'Entrar no Sistema'}
              </button>

              <div className="pt-2 border-t border-[#EADFCF] text-center">
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleDemoClient}
                  className="text-xs font-semibold text-[#A8532B] hover:underline inline-flex items-center gap-1"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Entrar com conta de demonstração (Paulo)
                </button>
              </div>
            </form>
          )}

          {mode === 'register' && (
            <form onSubmit={handleSubmitRegister} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-[#2C221E] block mb-1">Nome Completo *</label>
                <div className="relative">
                  <User className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    placeholder="Seu nome"
                    required
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#EADFCF] bg-white text-xs outline-hidden focus:border-[#A8532B]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-semibold text-[#2C221E] block mb-1">WhatsApp *</label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
                    <input
                      type="tel"
                      value={telefone}
                      onChange={(e) => setTelefone(e.target.value)}
                      placeholder="(35) 99999-9999"
                      required
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#EADFCF] bg-white text-xs outline-hidden focus:border-[#A8532B]"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#2C221E] block mb-1">Senha *</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
                    <input
                      type="password"
                      value={senha}
                      onChange={(e) => setSenha(e.target.value)}
                      placeholder="Mínimo 4 dígitos"
                      required
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#EADFCF] bg-white text-xs outline-hidden focus:border-[#A8532B]"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#2C221E] block mb-1">E-mail *</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="seu.email@exemplo.com"
                    required
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#EADFCF] bg-white text-xs outline-hidden focus:border-[#A8532B]"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#2C221E] block mb-1">Endereço para Entrega</label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={endereco}
                    onChange={(e) => setEndereco(e.target.value)}
                    placeholder="Rua, número e bairro (Itajubá - MG)"
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#EADFCF] bg-white text-xs outline-hidden focus:border-[#A8532B]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-[#A8532B] hover:bg-[#8F431E] disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-xs transition-colors mt-1"
              >
                {loading ? 'Salvando conta...' : 'Cadastrar e Entrar'}
              </button>
            </form>
          )}

          {mode === 'admin' && (
            <form onSubmit={handleSubmitAdmin} className="space-y-3.5">
              <div>
                <label className="text-xs font-semibold text-[#2C221E] block mb-1">E-mail da Confeitaria</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@laineefabiola.com.br"
                    required
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#EADFCF] bg-white text-xs outline-hidden focus:border-[#A8532B]"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#2C221E] block mb-1">Senha de Acesso</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
                  <input
                    type="password"
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#EADFCF] bg-white text-xs outline-hidden focus:border-[#A8532B]"
                  />
                </div>
              </div>

              <div className="p-2.5 bg-white rounded-xl border border-[#EADFCF] text-[11px] text-[#6E5D53]">
                <strong>Acesso de teste:</strong> <span className="font-mono">admin@laineefabiola.com.br</span> / <span className="font-mono">confeitaria2026</span>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-[#2C221E] hover:bg-[#3D302A] disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-xs transition-colors"
              >
                {loading ? 'Autenticando...' : 'Acessar Painel de Produção'}
              </button>

              <div className="pt-2 border-t border-[#EADFCF] text-center">
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleDemoAdmin}
                  className="text-xs font-semibold text-[#A8532B] hover:underline inline-flex items-center gap-1"
                >
                  <ShieldCheck className="w-3.5 h-3.5" /> Acesso rápido para avaliação (1 clique)
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
