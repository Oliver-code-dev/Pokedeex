import { montarLayout } from "../layout.js";
import { GERACOES, TIPOS_PT, TOTAL_POKEMON, TAMANHO_PAGINA, ANIMACAO_GERACAO_MS } from "../config.js";
import { getIndice, getIdsDoTipo, getVarios } from "../services/pokeapi.js";
import { getSessao, isFavorito, alternarFavorito } from "../storage.js";
import { criarCardPokemon, criarCardEsqueleto } from "../components/card.js";
import { criarTipo } from "../components/tipo.js";
import { criarFerramentaMenu } from "../components/ferramentas.js";
import { icone } from "../icons.js";
import { $, h, limpar, formatarNumero } from "../dom.js";

montarLayout({ ativo: "pokedex" });

const sessao = getSessao();
const LINHA = 5;

const estado = {
  busca: "",
  tipo: "",
  geracao: 0,
  ordem: "numero-asc",
  indice: [],
  visiveis: { 1: LINHA * 2 },
  limite: TAMANHO_PAGINA,
  pokemons: new Map(),
  falharam: new Set(),
  idsDoTipo: new Map(),
  erroTipo: false,
};

const ORDENS = {
  "numero-asc": { rotulo: "Número (crescente)", fn: (a, b) => a.id - b.id },
  "numero-desc": { rotulo: "Número (decrescente)", fn: (a, b) => b.id - a.id },
  "nome-asc": { rotulo: "Nome (A–Z)", fn: (a, b) => a.nome.localeCompare(b.nome) },
  "nome-desc": { rotulo: "Nome (Z–A)", fn: (a, b) => b.nome.localeCompare(a.nome) },
};

const conteudo = $("#conteudo");
const resumo = $("#resumo");

let rodada = 0;
let animacaoEmCurso = null;

async function carregarVisiveis(ids) {
  const faltando = ids.filter((id) => !estado.pokemons.has(id) && !estado.falharam.has(id));
  if (!faltando.length) return;
  const minha = ++rodada;
  const dados = await getVarios(faltando);
  dados.forEach((p, i) => {
    if (p) { estado.pokemons.set(p.id, p); estado.falharam.delete(p.id); }
    else estado.falharam.add(faltando[i]);
  });
  await animacaoEmCurso;
  if (minha === rodada) renderizar(false);
}

async function tentarDeNovo() {
  estado.falharam.clear();
  estado.erroTipo = false;
  await preparar();
}

async function preparar() {
  if (estado.tipo && !estado.idsDoTipo.has(estado.tipo)) {
    mostrarCarregando();
    try {
      estado.idsDoTipo.set(estado.tipo, new Set(await getIdsDoTipo(estado.tipo)));
    } catch {
      estado.erroTipo = true;
    }
  }
  renderizar(true);
}

function cardPokemon(item) {
  const p = estado.pokemons.get(item.id);
  if (!p) return estado.falharam.has(item.id) ? null : criarCardEsqueleto();
  return criarCardPokemon(p, {
    mostrarFavorito: Boolean(sessao),
    favoritado: sessao ? isFavorito(sessao.usuarioId, p.id) : false,
    aoFavoritar: (pk) => alternarFavorito(sessao.usuarioId, pk.id),
  });
}

const termoBusca = () => estado.busca.trim().toLowerCase().replace(/^#/, "").replace(/-/g, " ");

function combinaComBusca(item, termo) {
  if (!termo) return true;
  const carregado = estado.pokemons.get(item.id);
  return item.nome.toLowerCase().includes(termo)
    || String(item.id) === termo.replace(/^0+/, "")
    || formatarNumero(item.id).slice(1).includes(termo)
    || Boolean(carregado?.nomeJa && carregado.nomeJa.includes(termo));
}

function filtrar() {
  const termo = termoBusca();
  const doTipo = estado.tipo ? estado.idsDoTipo.get(estado.tipo) : null;
  const regiao = estado.geracao ? GERACOES[estado.geracao] : null;
  return estado.indice
    .filter((item) => !regiao || (item.id >= regiao.de && item.id <= regiao.ate))
    .filter((item) => !doTipo || doTipo.has(item.id))
    .filter((item) => combinaComBusca(item, termo))
    .sort(ORDENS[estado.ordem].fn);
}

const filtrosAtivos = () => Boolean(estado.busca.trim() || estado.tipo);

const reduzirMovimento = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function itensDaGeracao(numero) {
  const { de, ate } = GERACOES[numero];
  return estado.indice.filter((item) => item.id >= de && item.id <= ate).sort(ORDENS[estado.ordem].fn);
}

const rotuloBotao = (aberto) => (aberto ? "Mostrar Menos" : "Mostrar Mais");

function alternarGeracao(numero, secao, botao) {
  const todos = itensDaGeracao(numero);
  const abrir = (estado.visiveis[numero] ?? LINHA) < todos.length;
  estado.visiveis[numero] = abrir ? todos.length : LINHA;
  const mostrados = todos.slice(0, estado.visiveis[numero]);

  const grade = secao.querySelector(".grade-pokemon");
  const alturaAntes = grade.offsetHeight;
  grade.replaceChildren(...mostrados.map(cardPokemon).filter(Boolean));
  botao.textContent = rotuloBotao(abrir);
  botao.setAttribute("aria-expanded", String(abrir));

  const alturaDepois = grade.offsetHeight;
  if (!reduzirMovimento() && alturaAntes !== alturaDepois) {
    grade.style.overflow = "hidden";
    const terminar = () => { grade.style.overflow = ""; animacaoEmCurso = null; };
    animacaoEmCurso = grade.animate([{ height: `${alturaAntes}px` }, { height: `${alturaDepois}px` }], { duration: ANIMACAO_GERACAO_MS, easing: "ease-in-out" })
      .finished.then(terminar, terminar);
  }
  if (!abrir && secao.getBoundingClientRect().top < 0) {
    secao.scrollIntoView({ behavior: reduzirMovimento() ? "auto" : "smooth", block: "start" });
  }
  carregarVisiveis(mostrados.map((i) => i.id));
}

function secaoGeracao(numero, aoMostrar) {
  const { regiao } = GERACOES[numero];
  const todos = itensDaGeracao(numero);
  const quantos = Math.min(estado.visiveis[numero] ?? LINHA, todos.length);
  const mostrados = todos.slice(0, quantos);
  aoMostrar(mostrados);

  const aberto = quantos >= todos.length;
  const botao = h("button", {
    class: "link-destaque geracao__alternar", type: "button", "aria-expanded": String(aberto),
    onClick: () => alternarGeracao(numero, secao, botao),
  }, rotuloBotao(aberto));

  const secao = h("section", { class: "geracao", "aria-labelledby": `geracao-${numero}` },
    h("div", { class: "geracao__cabecalho" },
      h("h2", { class: "geracao__titulo", id: `geracao-${numero}` }, `${numero}ª Geração: ${regiao}`),
      todos.length > LINHA ? botao : null),
    h("div", { class: "grade-pokemon" }, mostrados.map(cardPokemon))
  );
  return secao;
}

function mostrarCarregando() {
  conteudo.setAttribute("aria-busy", "true");
  resumo.textContent = "Carregando Pokédex...";
  limpar(conteudo).append(h("div", { class: "grade-pokemon" }, Array.from({ length: LINHA * 2 }, criarCardEsqueleto)));
}

function limparFiltros() {
  Object.assign(estado, { busca: "", tipo: "", geracao: 0, ordem: "numero-asc", limite: TAMANHO_PAGINA, erroTipo: false });
  $("#busca").value = "";
  renderizar(true);
}

function botaoTentar(texto = "Tentar novamente") {
  return h("button", { class: "link-destaque", type: "button", onClick: tentarDeNovo }, texto);
}

function renderizar(voltarAoTopo) {
  if (voltarAoTopo) estado.limite = TAMANHO_PAGINA;
  conteudo.removeAttribute("aria-busy");
  limpar(conteudo);
  limpar(resumo);
  const precisam = [];

  if (estado.erroTipo) {
    conteudo.append(h("div", { class: "estado-vazio", role: "alert" },
      h("p", {}, "Não foi possível carregar o filtro de tipo. Verifique sua conexão e tente novamente."), botaoTentar()));
  } else if (filtrosAtivos()) {
    const lista = filtrar();
    const mostrados = lista.slice(0, estado.limite);
    precisam.push(...mostrados);
    resumo.append(`${lista.length} resultado(s)`, h("button", { type: "button", onClick: limparFiltros }, "Limpar filtros"));
    if (!lista.length) {
      conteudo.append(h("p", { class: "estado-vazio" }, "Nenhum Pokémon encontrado para essa busca."));
    } else {
      conteudo.append(h("div", { class: "grade-pokemon" }, mostrados.map(cardPokemon)));
      if (lista.length > mostrados.length) {
        conteudo.append(h("div", { class: "centro" }, h("button", {
          class: "btn btn--secundario", type: "button",
          onClick: () => { estado.limite += TAMANHO_PAGINA; renderizar(false); },
        }, "Carregar mais")));
      }
    }
  } else {
    const numeros = estado.geracao ? [estado.geracao] : Object.keys(GERACOES).map(Number);
    conteudo.append(...numeros.map((n) => secaoGeracao(n, (itens) => precisam.push(...itens))));
    if (estado.geracao || estado.ordem !== "numero-asc") resumo.append("Filtros ativos.", h("button", { type: "button", onClick: limparFiltros }, "Limpar filtros"));
  }

  if (estado.falharam.size) {
    const aindaVisiveis = precisam.filter((i) => estado.falharam.has(i.id)).length;
    if (aindaVisiveis) resumo.append(` ${aindaVisiveis} Pokémon não puderam ser carregados. `, botaoTentar("Tentar de novo"));
  }
  marcarBotoes();
  carregarVisiveis(precisam.map((i) => i.id));
}

const botoesBarra = [];

function criarFerramenta({ id, ...cfg }) {
  const padrao = id === "ordem" ? "numero-asc" : id === "geracao" ? 0 : "";
  const ferramenta = criarFerramentaMenu({ ...cfg, padrao, aoMudar: () => (id === "tipo" ? preparar() : renderizar(true)) });
  botoesBarra.push(ferramenta);
  return ferramenta.el;
}

const marcarBotoes = () => botoesBarra.forEach((f) => f.marcar());

function montarBarra() {
  $("#icone-lupa").replaceWith(icone("lupa"));
  $("#form-busca").addEventListener("submit", (e) => e.preventDefault());
  $("#busca").addEventListener("input", (e) => { estado.busca = e.target.value; renderizar(true); });

  const tipos = Object.keys(TIPOS_PT);
  $("#botoes").append(
    criarFerramenta({
      id: "tipo", icone: "filtro", rotulo: "Filtrar por tipo", titulo: "Tipo",
      opcoes: () => [{ valor: "", rotulo: "Todos os tipos" }, ...tipos.map((t) => ({ valor: t, rotulo: TIPOS_PT[t], icone: criarTipo(t) }))],
      atual: () => estado.tipo, aoEscolher: (v) => { estado.tipo = v; estado.erroTipo = false; },
    }),
    criarFerramenta({
      id: "geracao", icone: "globo", rotulo: "Filtrar por região", titulo: "Região",
      opcoes: () => [{ valor: 0, rotulo: "Todas as regiões" }, ...Object.entries(GERACOES).map(([n, g]) => ({ valor: Number(n), rotulo: `${n}ª — ${g.regiao}` }))],
      atual: () => estado.geracao, aoEscolher: (v) => { estado.geracao = v; if (v && !estado.visiveis[v]) estado.visiveis[v] = LINHA * 2; },
    }),
    criarFerramenta({
      id: "ordem", icone: "ordenar", rotulo: "Ordenar", titulo: "Ordenar por",
      opcoes: () => Object.entries(ORDENS).map(([valor, o]) => ({ valor, rotulo: o.rotulo })),
      atual: () => estado.ordem, aoEscolher: (v) => { estado.ordem = v; },
    }),
    h("button", {
      class: "btn-icone", type: "button", "aria-label": "Abrir um Pokémon aleatório", title: "Pokémon aleatório",
      onClick: () => { window.location.href = `detalhes.html?id=${1 + Math.floor(Math.random() * TOTAL_POKEMON)}`; },
    }, icone("dado"))
  );
}

async function iniciar() {
  mostrarCarregando();
  try {
    estado.indice = await getIndice();
  } catch {
    limpar(resumo);
    conteudo.removeAttribute("aria-busy");
    limpar(conteudo).append(h("div", { class: "estado-vazio", role: "alert" },
      h("p", {}, "Não foi possível carregar a Pokédex. Verifique sua conexão e tente novamente."),
      h("button", { class: "link-destaque", type: "button", onClick: iniciar }, "Tentar novamente")));
    return;
  }
  await preparar();
}

montarBarra();
await iniciar();
