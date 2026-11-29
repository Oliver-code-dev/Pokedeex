export const POKEAPI = "https://pokeapi.co/api/v2";

export const SERVICO_TESTE = "https://jsonplaceholder.typicode.com";

export const CACHE_VERSAO = 4;

export const IMAGEM_RESERVA = "assets/img/pokemon-reserva.svg";

export const CACHE_VALIDADE_MS = 7 * 24 * 60 * 60 * 1000;

export const TIMEOUT_MS = 10000;

export const TAMANHO_PAGINA = 20;

export const AVISO_DURACAO_MS = 3200;
export const SAIDA_CARD_MS = 300;
export const ANIMACAO_GERACAO_MS = 450;

export const TAMANHO_ARTE = 475;

export const IDS_INICIAIS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export const GERACOES = {
  1: { regiao: "Kanto", de: 1, ate: 151 },
  2: { regiao: "Johto", de: 152, ate: 251 },
  3: { regiao: "Hoenn", de: 252, ate: 386 },
  4: { regiao: "Sinnoh", de: 387, ate: 493 },
  5: { regiao: "Unova", de: 494, ate: 649 },
  6: { regiao: "Kalos", de: 650, ate: 721 },
  7: { regiao: "Alola", de: 722, ate: 809 },
  8: { regiao: "Galar", de: 810, ate: 905 },
  9: { regiao: "Paldea", de: 906, ate: 1025 },
};

export const TIPOS_PT = {
  normal: "Normal", fire: "Fogo", water: "Água", electric: "Elétrico", grass: "Planta",
  ice: "Gelo", fighting: "Lutador", poison: "Veneno", ground: "Terra", flying: "Voador",
  psychic: "Psíquico", bug: "Inseto", rock: "Pedra", ghost: "Fantasma", dragon: "Dragão",
  dark: "Sombrio", steel: "Aço", fairy: "Fada",
};

export const TIPOS_COM_ICONE = Object.keys(TIPOS_PT);

export const STATS = [
  { chave: "hp", rotulo: "HP" },
  { chave: "attack", rotulo: "Ataque" },
  { chave: "defense", rotulo: "Defesa" },
  { chave: "special-attack", rotulo: "At. Esp." },
  { chave: "special-defense", rotulo: "Def. Esp." },
  { chave: "speed", rotulo: "Velocidade" },
];
export const STAT_MAXIMO = 255;

export const CHAVES = {
  usuarios: "gugudex:usuarios",
  sessao: "gugudex:sessao",
  favoritos: "gugudex:favoritos",
  comparacoes: "gugudex:comparacoes",
  newsletter: "gugudex:newsletter",
  cache: "gugudex:cache",
};

export const TOTAL_POKEMON = GERACOES[9].ate;

