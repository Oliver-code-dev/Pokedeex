const SELETOR = [
  "main > section:not(.hero):not(.dt-topo) > .container",
  ".col-secao",
  ".geracao",
  ".site-footer > .container",
].join(", ");

const jaApareceram = new Set();

function chaveDe(el) {
  const dono = el.matches(".container") ? el.parentElement : el;
  return `${location.pathname}|${dono.id || dono.getAttribute("aria-labelledby") || dono.className}`;
}

export function surgirAoRolar() {
  if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const observador = new IntersectionObserver((entradas) => {
    for (const entrada of entradas) {
      if (!entrada.isIntersecting) continue;
      entrada.target.classList.add("surgir--visivel");
      jaApareceram.add(chaveDe(entrada.target));
      observador.unobserve(entrada.target);
    }
  }, { threshold: 0, rootMargin: "0px 0px -10% 0px" });

  const preparar = (el) => {
    if (el.classList.contains("surgir")) return;
    el.classList.add("surgir");
    if (jaApareceram.has(chaveDe(el))) el.classList.add("surgir--visivel");
    else observador.observe(el);
  };
  const varrer = (raiz) => {
    if (raiz.matches?.(SELETOR)) preparar(raiz);
    raiz.querySelectorAll?.(SELETOR).forEach(preparar);
  };

  varrer(document);
  new MutationObserver((mudancas) => {
    for (const m of mudancas) m.addedNodes.forEach((no) => no.nodeType === 1 && varrer(no));
  }).observe(document.body, { childList: true, subtree: true });
}
