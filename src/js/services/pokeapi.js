import { POKEAPI, IMAGEM_RESERVA, CACHE_VERSAO, CACHE_VALIDADE_MS, CHAVES, GERACOES, TIPOS_PT, TOTAL_POKEMON } from "../config.js";
import { DADOS_PT } from "../dados-pt.js";
import { ler, gravar } from "../storage.js";
import { get } from "./http.js";

const capitalizar = (texto = "") =>
  texto.split("-").map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(" ");

const idDaUrl = (url) => Number(url.match(/\/(\d+)\/?$/)?.[1]);

const emAndamento = new Map();

const chaveCache = (tipo, id) => `${CHAVES.cache}:v${CACHE_VERSAO}:${tipo}:${id}`;

async function comCache(tipo, id, carregar) {
  const chave = chaveCache(tipo, id);
  const guardado = ler(chave);
  const fresco = guardado && Date.now() - guardado.salvoEm < CACHE_VALIDADE_MS;
  if (fresco) return guardado.dados;
  if (emAndamento.has(chave)) return emAndamento.get(chave);

  const promessa = carregar()
    .then((dados) => { gravar(chave, { salvoEm: Date.now(), dados }); return dados; })
    .catch((erro) => {
      if (guardado) return guardado.dados;
      throw erro;
    })
    .finally(() => emAndamento.delete(chave));
  emAndamento.set(chave, promessa);
  return promessa;
}

export function getIndice() {
  return comCache("indice", "todos", async () => {
    const r = await get(`${POKEAPI}/pokemon?limit=100000&offset=0`);
    const lista = r.results
      .map((item) => ({ id: idDaUrl(item.url), nome: capitalizar(item.name) }))
      .filter((item) => item.id >= 1 && item.id <= TOTAL_POKEMON)
      .sort((a, b) => a.id - b.id);
    if (!lista.length) throw new Error("A PokéAPI não devolveu nenhum Pokémon.");
    return lista;
  });
}

export function getIdsDoTipo(tipo) {
  return comCache("tipo", tipo, async () => {
    const r = await get(`${POKEAPI}/type/${tipo}`);
    return r.pokemon.map((item) => idDaUrl(item.pokemon.url)).filter((id) => id >= 1 && id <= TOTAL_POKEMON);
  });
}

function normalizarPokemon(pokemon, especie) {
  const nomeEn = especie.names.find((n) => n.language.name === "en")?.name ?? capitalizar(pokemon.name);
  const jp = especie.names.find((n) => n.language.name === "ja-Hrkt") ?? especie.names.find((n) => n.language.name === "ja");
  const geracao = Number(especie.generation.url.match(/\/generation\/(\d+)\//)[1]);
  const tipos = [...pokemon.types].sort((a, b) => a.slot - b.slot).map((t) => t.type.name);
  const stats = Object.fromEntries(pokemon.stats.map((s) => [s.stat.name, s.base_stat]));
  const artes = pokemon.sprites.other?.["official-artwork"];
  const regiao = GERACOES[geracao]?.regiao ?? "";

  return {
    id: pokemon.id,
    slug: pokemon.name,
    nome: nomeEn,
    nomeJa: jp?.name ?? "",
    tipos,
    stats,
    peso: pokemon.weight / 10,
    altura: pokemon.height / 10,
    geracao,
    regiao,
    imagem: artes?.front_default ?? pokemon.sprites.front_default ?? IMAGEM_RESERVA,
    imagemBrilhante: artes?.front_shiny ?? null,
    descricao: DADOS_PT[pokemon.id]?.descricao ??
      `${nomeEn} é um Pokémon do tipo ${tipos.map((t) => TIPOS_PT[t] ?? t).join(" / ")} ` +
      `da ${geracao}ª geração${regiao ? `, da região de ${regiao}` : ""}. ` +
      `Pesa ${String(pokemon.weight / 10).replace(".", ",")} kg e mede ${String(pokemon.height / 10).replace(".", ",")} m.`,
    cadeiaEvolucao: especie.evolution_chain?.url ?? null,
  };
}

export function getPokemon(id) {
  return comCache("pokemon", id, async () => {
    const [pokemon, especie] = await Promise.all([
      get(`${POKEAPI}/pokemon/${id}`),
      get(`${POKEAPI}/pokemon-species/${id}`),
    ]);
    return normalizarPokemon(pokemon, especie);
  });
}

export async function getVarios(ids) {
  const resultados = await Promise.allSettled(ids.map(getPokemon));
  return resultados.map((r) => (r.status === "fulfilled" ? r.value : null));
}

function achatarEvolucoes(cadeia) {
  const estagios = [];
  let atual = [{ no: cadeia, nivel: null }];
  while (atual.length) {
    estagios.push(
      atual.map(({ no, nivel }) => ({
        id: Number(no.species.url.match(/\/pokemon-species\/(\d+)\//)[1]),
        nivel,
      }))
    );
    atual = atual.flatMap(({ no }) =>
      no.evolves_to.map((prox) => {
        const det = prox.evolution_details[0] ?? {};
        return { no: prox, nivel: det.min_level ?? (det.trigger?.name === "trade" ? "Troca" : det.item ? "Pedra ou item" : "?") };
      })
    );
  }
  return estagios;
}

const QTD_MOVIMENTOS = 4;

function getMovimento(nome) {
  return comCache("movimento", nome, async () => {
    const m = await get(`${POKEAPI}/move/${nome}`);
    return { nome: capitalizar(m.name), tipo: m.type.name, pp: m.pp ?? 0 };
  });
}

function getMovimentos(id) {
  return comCache("movimentos", id, async () => {
    const { moves } = await get(`${POKEAPI}/pokemon/${id}`);
    const porNivel = moves
      .map((m) => {
        const subindo = m.version_group_details.filter((d) => d.move_learn_method.name === "level-up");
        return { nome: m.move.name, nivel: subindo.length ? subindo[subindo.length - 1].level_learned_at : null };
      })
      .filter((m) => m.nivel !== null)
      .sort((a, b) => a.nivel - b.nivel || a.nome.localeCompare(b.nome));
    const escolhidos = (porNivel.length ? porNivel : moves.map((m) => ({ nome: m.move.name })))
      .slice(0, QTD_MOVIMENTOS);
    return Promise.all(escolhidos.map((m) => getMovimento(m.nome)));
  });
}

export function getDetalhes(id) {
  return comCache("detalhes", id, async () => {
    const base = await getPokemon(id);
    const [evolucao, movimentos] = await Promise.all([
      base.cadeiaEvolucao ? get(base.cadeiaEvolucao).then((c) => achatarEvolucoes(c.chain)) : [],
      DADOS_PT[id]?.movimentos ?? getMovimentos(id),
    ]);
    const { cadeiaEvolucao, ...resto } = base;
    return { ...resto, movimentos, evolucao };
  });
}

