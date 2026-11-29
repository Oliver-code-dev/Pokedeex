import { TIMEOUT_MS } from "../config.js";

export class ErroHttp extends Error {
  constructor(status, url) {
    super(`Resposta HTTP ${status} para ${url}`);
    this.name = "ErroHttp";
    this.status = status;
  }
}

export class ErroTimeout extends Error {
  constructor(url) {
    super(`Tempo esgotado ao acessar ${url}`);
    this.name = "ErroTimeout";
  }
}

export class ErroRede extends Error {
  constructor(url) {
    super(`Falha de rede ao acessar ${url}`);
    this.name = "ErroRede";
  }
}

export async function requisitar(url, { metodo = "GET", corpo, timeout = TIMEOUT_MS } = {}) {
  const controle = new AbortController();
  const relogio = setTimeout(() => controle.abort(), timeout);
  let resposta;
  try {
    resposta = await fetch(url, {
      method: metodo,
      headers: corpo === undefined ? undefined : { "Content-Type": "application/json" },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
      signal: controle.signal,
    });
  } catch (erro) {
    throw erro?.name === "AbortError" ? new ErroTimeout(url) : new ErroRede(url);
  } finally {
    clearTimeout(relogio);
  }
  if (!resposta.ok) throw new ErroHttp(resposta.status, url);
  const texto = await resposta.text();
  return texto ? JSON.parse(texto) : null;
}

export const get = (url, opcoes) => requisitar(url, { ...opcoes, metodo: "GET" });
export const post = (url, corpo, opcoes) => requisitar(url, { ...opcoes, metodo: "POST", corpo });
export const put = (url, corpo, opcoes) => requisitar(url, { ...opcoes, metodo: "PUT", corpo });
export const del = (url, opcoes) => requisitar(url, { ...opcoes, metodo: "DELETE" });

