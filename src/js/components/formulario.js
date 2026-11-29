import { $, $$, toast } from "../dom.js";

export function mostrarErro(form, nomeCampo, mensagem) {
  const input = form.elements[nomeCampo];
  const span = $(`#erro-${nomeCampo}`, form);
  if (span) span.textContent = mensagem;
  if (input) {
    if (mensagem) input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
    input.closest(".campo")?.classList.toggle("campo--erro", Boolean(mensagem));
  }
}

export function mostrarErroGeral(mensagem) {
  const el = $("#erro-geral");
  if (el) el.textContent = mensagem;
}

export function validarAoSair(form, validadores) {
  for (const [campo, fn] of Object.entries(validadores)) {
    const input = form.elements[campo];
    input.addEventListener("blur", () => mostrarErro(form, campo, fn()));
    input.addEventListener("input", () => { if (input.hasAttribute("aria-invalid")) mostrarErro(form, campo, fn()); });
  }
}

export function ativarBotoesSociais() {
  $$(".auth__social").forEach((b) =>
    b.addEventListener("click", () => toast(`Entrar com ${b.dataset.rede} ainda não está disponível.`, "erro")));
}

