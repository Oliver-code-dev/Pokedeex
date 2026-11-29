import { AVISO_DURACAO_MS } from "./config.js";

export function h(tag, atributos = {}, ...filhos) {
  const el = document.createElement(tag);
  for (const [chave, valor] of Object.entries(atributos || {})) {
    if (valor === false || valor == null) continue;
    if (chave === "class") el.className = valor;
    else if (chave === "dataset") Object.assign(el.dataset, valor);
    else if (chave.startsWith("on") && typeof valor === "function") {
      el.addEventListener(chave.slice(2).toLowerCase(), valor);
    } else if (valor === true) el.setAttribute(chave, "");
    else el.setAttribute(chave, valor);
  }
  for (const filho of filhos.flat()) {
    if (filho == null || filho === false) continue;
    el.append(filho.nodeType ? filho : document.createTextNode(String(filho)));
  }
  return el;
}

export const $ = (seletor, raiz = document) => raiz.querySelector(seletor);
export const $$ = (seletor, raiz = document) => [...raiz.querySelectorAll(seletor)];

export function limpar(el) {
  while (el.firstChild) el.removeChild(el.firstChild);
  return el;
}

export const formatarNumero = (id) => `#${String(id).padStart(4, "0")}`;

export function reiniciarAnimacao(el, classe) {
  el.classList.remove(classe);
  void el.offsetWidth;
  el.classList.add(classe);
}

export function toast(mensagem, tipo = "sucesso") {
  let area = $(".toast-area");
  if (!area) {
    area = h("div", { class: "toast-area", role: "status", "aria-live": "polite" });
    document.body.append(area);
  }
  const item = h("div", { class: `toast toast--${tipo}` }, mensagem);
  area.append(item);
  setTimeout(() => item.remove(), AVISO_DURACAO_MS);
}
