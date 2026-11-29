import { SERVICO_TESTE } from "../config.js";
import { post, put, del } from "./http.js";

const montarCorpo = ({ titulo, a, b, favorita }) => ({
  title: titulo,
  body: `Pokémon ${a} vs ${b}${favorita ? " (favorita)" : ""}`,
  userId: 1,
});

export async function criarComparacaoRemota(comparacao) {
  const resposta = await post(`${SERVICO_TESTE}/posts`, montarCorpo(comparacao));
  return resposta.id;
}

export function atualizarComparacaoRemota(remotoId, comparacao) {
  return put(`${SERVICO_TESTE}/posts/${remotoId}`, { id: remotoId, ...montarCorpo(comparacao) });
}

export function removerComparacaoRemota(remotoId) {
  return del(`${SERVICO_TESTE}/posts/${remotoId}`);
}

