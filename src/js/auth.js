import { CHAVES } from "./config.js";
import { ler, gravar, getSessao, iniciarSessao } from "./storage.js";

const paraHex = (buffer) => [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, "0")).join("");

const ERRO_SEM_CRIPTOGRAFIA = "Este navegador não oferece criptografia nesta página. Abra o site por localhost ou HTTPS.";

async function hashSenha(senha, sal) {
  if (!globalThis.crypto?.subtle) return null;
  const dados = new TextEncoder().encode(`${sal}:${senha}`);
  return paraHex(await crypto.subtle.digest("SHA-256", dados));
}

const gerarSal = () => paraHex(crypto.getRandomValues(new Uint8Array(12)));

export const validar = {
  nome(valor) {
    const v = valor.trim();
    if (!v) return "Informe um nome de usuário.";
    if (v.length < 3) return "Use pelo menos 3 caracteres.";
    if (v.length > 20) return "Use no máximo 20 caracteres.";
    if (!/^[\p{L}\p{N}_.-]+$/u.test(v)) return "Use apenas letras, números, ponto, hífen ou _.";
    return "";
  },
  email(valor) {
    const v = valor.trim();
    if (!v) return "Informe seu e-mail.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return "E-mail inválido.";
    return "";
  },
  senha(valor) {
    if (!valor) return "Informe uma senha.";
    if (valor.length < 6) return "A senha precisa ter pelo menos 6 caracteres.";
    if (!/\p{L}/u.test(valor) || !/\d/.test(valor)) return "Use pelo menos uma letra e um número na senha.";
    return "";
  },
  confirmacao(senha, confirmacao) {
    if (!confirmacao) return "Confirme sua senha.";
    if (senha !== confirmacao) return "As senhas não coincidem.";
    return "";
  },
};

const getUsuarios = () => ler(CHAVES.usuarios, []);
const norm = (t) => t.trim().toLowerCase();

export async function registrar({ nome, email, senha }) {
  const usuarios = getUsuarios();
  if (usuarios.some((u) => norm(u.nome) === norm(nome))) {
    return { ok: false, campo: "nome", erro: "Este nome de usuário já está em uso." };
  }
  if (usuarios.some((u) => norm(u.email) === norm(email))) {
    return { ok: false, campo: "email", erro: "Já existe uma conta com este e-mail." };
  }
  const sal = gerarSal();
  const senhaHash = await hashSenha(senha, sal);
  if (!senhaHash) return { ok: false, campo: "geral", erro: ERRO_SEM_CRIPTOGRAFIA };
  const usuario = {
    id: `u${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    nome: nome.trim(),
    email: email.trim(),
    sal,
    senhaHash,
    criadoEm: Date.now(),
  };
  if (!gravar(CHAVES.usuarios, [...usuarios, usuario])) {
    return { ok: false, campo: "geral", erro: "Não foi possível salvar (armazenamento do navegador bloqueado)." };
  }
  iniciarSessao(usuario, true);
  return { ok: true };
}

export async function entrar({ identificador, senha, lembrar }) {
  const alvo = norm(identificador);
  const usuario = getUsuarios().find((u) => norm(u.nome) === alvo || norm(u.email) === alvo);
  const generico = { ok: false, campo: "geral", erro: "Usuário ou senha incorretos." };
  if (!usuario) return generico;
  const hash = await hashSenha(senha, usuario.sal);
  if (!hash) return { ok: false, campo: "geral", erro: ERRO_SEM_CRIPTOGRAFIA };
  if (hash !== usuario.senhaHash) return generico;
  iniciarSessao(usuario, lembrar);
  return { ok: true };
}

export function redirecionarSeLogado(destino = "pokedex.html") {
  if (getSessao()) window.location.replace(destino);
}

export function exigirLogin() {
  const sessao = getSessao();
  if (!sessao) {
    const volta = encodeURIComponent(location.pathname.split("/").pop() + location.search);
    window.location.replace(`login.html?next=${volta}`);
  }
  return sessao;
}

export function destinoPosLogin() {
  const next = new URLSearchParams(location.search).get("next");
  return next && /^[\w-]+\.html(\?[\w=&%.-]*)?$/.test(next) ? next : "pokedex.html";
}

