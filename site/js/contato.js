/* Modal "Entre em contato": captura de UTMs, validação e envio para a Edge Function do Supabase. */
(function () {
  "use strict";

  var ENDPOINT = "https://yoboxtdpntsjmhdcfulu.supabase.co/functions/v1/enviar-contato";
  var CHAVE_RASTREIO = "dm_rastreio";
  var VALIDADE_RASTREIO_MS = 30 * 24 * 60 * 60 * 1000; // 30 dias
  var PARAMS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "fbclid"];

  /* ---------- Rastreamento (UTMs, gclid, fbclid, referrer, landing page) ---------- */

  function corta(v) { return v ? String(v).slice(0, 500) : null; }

  function lerRastreio() {
    try {
      var salvo = JSON.parse(localStorage.getItem(CHAVE_RASTREIO) || "null");
      if (salvo && Date.now() - salvo.ts < VALIDADE_RASTREIO_MS) return salvo;
    } catch (e) { /* localStorage indisponível */ }
    return null;
  }

  var rastreioAtual = (function capturar() {
    var url = new URLSearchParams(location.search);
    var temParam = PARAMS.some(function (p) { return url.get(p); });
    var salvo = lerRastreio();
    // Último toque com UTM vence; visita sem UTM não apaga a origem paga anterior.
    if (salvo && !temParam) return salvo;

    var ref = document.referrer;
    try { if (ref && new URL(ref).origin === location.origin) ref = ""; } catch (e) { ref = ""; }

    var dados = { ts: Date.now(), referrer: corta(ref), landing_page: corta(location.pathname + location.search) };
    PARAMS.forEach(function (p) { dados[p] = corta(url.get(p)); });
    try { localStorage.setItem(CHAVE_RASTREIO, JSON.stringify(dados)); } catch (e) { /* ignora */ }
    return dados;
  })();

  /* ---------- Países ---------- */

  // [ISO, nome, DDI]. Brasil é o padrão.
  var PAISES = [
    ["BR", "Brasil", "55"],
    ["DE", "Alemanha", "49"], ["AO", "Angola", "244"], ["AR", "Argentina", "54"], ["AU", "Austrália", "61"],
    ["AT", "Áustria", "43"], ["BE", "Bélgica", "32"], ["BO", "Bolívia", "591"], ["CA", "Canadá", "1"],
    ["CL", "Chile", "56"], ["CN", "China", "86"], ["CO", "Colômbia", "57"], ["AE", "Emirados Árabes", "971"],
    ["ES", "Espanha", "34"], ["US", "Estados Unidos", "1"], ["FR", "França", "33"], ["NL", "Holanda", "31"],
    ["IN", "Índia", "91"], ["IE", "Irlanda", "353"], ["IL", "Israel", "972"], ["IT", "Itália", "39"],
    ["JP", "Japão", "81"], ["MX", "México", "52"], ["MZ", "Moçambique", "258"], ["PY", "Paraguai", "595"],
    ["PE", "Peru", "51"], ["PT", "Portugal", "351"], ["GB", "Reino Unido", "44"], ["CH", "Suíça", "41"],
    ["UY", "Uruguai", "598"], ["VE", "Venezuela", "58"]
  ];

  function bandeira(iso) {
    return String.fromCodePoint.apply(null, iso.split("").map(function (c) { return 0x1f1e6 + c.charCodeAt(0) - 65; }));
  }

  /* ---------- Validação ---------- */

  var DDDS_BR = "11 12 13 14 15 16 17 18 19 21 22 24 27 28 31 32 33 34 35 37 38 41 42 43 44 45 46 47 48 49 51 53 54 55 " +
    "61 62 63 64 65 66 67 68 69 71 73 74 75 77 79 81 82 83 84 85 86 87 88 89 91 92 93 94 95 96 97 98 99";
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function soDigitos(v) { return (v || "").replace(/\D/g, ""); }

  function telefoneBrValido(d) {
    d = d.replace(/^0+/, ""); // aceita "011..." (prefixo de operadora/longa distância)
    if (d.length !== 10 && d.length !== 11) return false;
    if (DDDS_BR.indexOf(d.slice(0, 2)) === -1) return false;
    return d.length === 11 ? d[2] === "9" : /[2-5]/.test(d[2]);
  }

  function mascaraBr(d) {
    d = d.slice(0, 11);
    if (d.length <= 2) return d.length ? "(" + d : "";
    if (d.length <= 6) return "(" + d.slice(0, 2) + ") " + d.slice(2);
    if (d.length <= 10) return "(" + d.slice(0, 2) + ") " + d.slice(2, 6) + "-" + d.slice(6);
    return "(" + d.slice(0, 2) + ") " + d.slice(2, 7) + "-" + d.slice(7);
  }

  /* ---------- Modal ---------- */

  var modal = document.getElementById("modal-contato");
  var form = document.getElementById("form-contato");
  if (!modal || !form || typeof modal.showModal !== "function") return; // sem suporte: links seguem para #contato

  var campos = {
    nome: form.elements.nome,
    email: form.elements.email,
    pais: form.elements.pais,
    telefone: form.elements.telefone,
    consentimento: form.elements.consentimento
  };
  var status = document.getElementById("form-status");
  var botao = form.querySelector('button[type="submit"]');
  var abertoEm = 0;
  var enviando = false;

  PAISES.forEach(function (p) {
    var opt = document.createElement("option");
    opt.value = p[0];
    opt.textContent = bandeira(p[0]) + " +" + p[2];
    opt.title = p[1];
    opt.setAttribute("aria-label", p[1] + " +" + p[2]);
    campos.pais.appendChild(opt);
  });
  campos.pais.value = "BR";

  function abrir(ev) {
    if (ev) ev.preventDefault();
    abertoEm = Date.now();
    setStatus("", "");
    if (!modal.open) modal.showModal();
    campos.nome.focus();
  }

  function fechar() { modal.close(); }

  document.querySelectorAll("[data-abrir-contato]").forEach(function (el) { el.addEventListener("click", abrir); });
  modal.querySelector("[data-fechar-contato]").addEventListener("click", fechar);
  modal.addEventListener("click", function (ev) { if (ev.target === modal) fechar(); }); // clique no fundo

  function atualizarPlaceholder() {
    campos.telefone.placeholder = campos.pais.value === "BR" ? "(11) 91234-5678" : "Número com código de área";
  }
  campos.pais.addEventListener("change", function () {
    var d = soDigitos(campos.telefone.value);
    campos.telefone.value = campos.pais.value === "BR" ? mascaraBr(d) : d;
    atualizarPlaceholder();
  });
  campos.telefone.addEventListener("input", function () {
    if (campos.pais.value === "BR") campos.telefone.value = mascaraBr(soDigitos(campos.telefone.value).replace(/^0+/, ""));
  });

  function mostrarErro(nome, msg) {
    var el = document.getElementById("erro-" + nome);
    if (el) el.textContent = msg || "";
    var campo = campos[nome];
    if (campo) {
      if (msg) campo.setAttribute("aria-invalid", "true");
      else campo.removeAttribute("aria-invalid");
    }
  }

  function validar() {
    var erros = {};
    var nome = campos.nome.value.trim();
    if (nome.length < 2) erros.nome = "Informe seu nome.";

    var email = campos.email.value.trim();
    if (!EMAIL_RE.test(email) || email.length > 254) erros.email = "Informe um e-mail válido (ex.: nome@email.com).";

    var d = soDigitos(campos.telefone.value);
    if (campos.pais.value === "BR") {
      if (!telefoneBrValido(d)) erros.telefone = "Informe DDD + número (ex.: (11) 91234-5678).";
    } else if (d.length < 6 || d.length > 14) {
      erros.telefone = "Informe o número com código de área.";
    }

    if (!campos.consentimento.checked) erros.consentimento = "Marque a autorização para podermos retornar.";

    ["nome", "email", "telefone", "consentimento"].forEach(function (k) { mostrarErro(k, erros[k]); });
    return erros;
  }

  ["nome", "email", "telefone"].forEach(function (k) {
    campos[k].addEventListener("blur", function () {
      if (campos[k].value) mostrarErro(k, validar()[k]);
    });
  });
  campos.consentimento.addEventListener("change", function () { if (campos.consentimento.checked) mostrarErro("consentimento", ""); });

  function setStatus(msg, tipo) {
    status.textContent = msg;
    status.className = "form-status" + (tipo ? " " + tipo : "");
  }

  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    if (enviando) return;
    setStatus("", "");

    var erros = validar();
    var primeiro = Object.keys(erros)[0];
    if (primeiro) { campos[primeiro].focus(); return; }

    var rastreio = lerRastreio() || rastreioAtual;
    var corpo = {
      nome: campos.nome.value.trim(),
      email: campos.email.value.trim(),
      pais: campos.pais.value,
      telefone: soDigitos(campos.telefone.value),
      consentimento: true,
      website: form.elements.website.value,
      tempo_ms: Date.now() - abertoEm,
      rastreio: {
        utm_source: rastreio.utm_source, utm_medium: rastreio.utm_medium, utm_campaign: rastreio.utm_campaign,
        utm_term: rastreio.utm_term, utm_content: rastreio.utm_content, gclid: rastreio.gclid, fbclid: rastreio.fbclid,
        referrer: rastreio.referrer, landing_page: rastreio.landing_page
      }
    };

    enviando = true;
    botao.disabled = true;
    botao.textContent = "Enviando…";

    fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(corpo)
    })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, json: j }; });
      })
      .then(function (res) {
        if (res.status === 201) {
          form.reset();
          campos.pais.value = "BR";
          atualizarPlaceholder();
          setStatus("Recebemos seus dados! A equipe da Dra. Marina vai entrar em contato em breve.", "ok");
        } else if (res.status === 400 && res.json.campos) {
          Object.keys(res.json.campos).forEach(function (k) { mostrarErro(k, res.json.campos[k]); });
          setStatus("Confira os campos destacados.", "falha");
        } else if (res.status === 429) {
          setStatus("Muitas tentativas seguidas. Aguarde alguns minutos e tente de novo.", "falha");
        } else {
          setStatus("Não foi possível enviar agora. Tente novamente em instantes.", "falha");
        }
      })
      .catch(function () {
        setStatus("Sem conexão. Verifique sua internet e tente novamente.", "falha");
      })
      .then(function () {
        enviando = false;
        botao.disabled = false;
        botao.textContent = "Enviar";
      });
  });

  // Link direto para o formulário: /#entre-em-contato
  if (location.hash === "#entre-em-contato") abrir();
})();
