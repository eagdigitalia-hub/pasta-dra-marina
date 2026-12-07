// Edge Function: enviar-contato
// Recebe o formulário "Entre em contato" do site da Dra. Marina e grava em public.leads.
// Endpoint público (verify_jwt = false): toda a proteção é feita aqui dentro —
// allowlist de origem, limites de tamanho, honeypot, rate limit e validação.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { parsePhoneNumberFromString } from "npm:libphonenumber-js@1/max";

// ─── CONFIGURAÇÃO ──────────────────────────────────────────────────────────────
// >>> Quando o site tiver domínio próprio, adicione aqui (ex.: "https://www.dramarinacosta.com.br").
const ORIGENS_PERMITIDAS: string[] = [
  "https://dra-marina-site.eag-digital-ia.workers.dev", // Cloudflare Workers
  "https://dra-marina-site.pages.dev", // Cloudflare Pages
];
// Prévias do Cloudflare Pages (<hash>.dra-marina-site.pages.dev) e testes locais.
const ORIGENS_REGEX: RegExp[] = [
  /^https:\/\/[a-z0-9-]+\.dra-marina-site\.pages\.dev$/,
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/,
];

const LIMITES = {
  ip: { max: 5, janelaSeg: 10 * 60 }, // 5 envios por IP a cada 10 min
  email: { max: 3, janelaSeg: 24 * 60 * 60 }, // 3 envios por e-mail por dia
  global: { max: 200, janelaSeg: 60 * 60 }, // teto geral: 200 por hora
};
const MAX_CORPO_BYTES = 4096;
const MIN_TEMPO_PREENCHIMENTO_MS = 2000;
const CAMPOS_RASTREIO = [
  "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content",
  "gclid", "fbclid", "referrer", "landing_page",
] as const;
// ───────────────────────────────────────────────────────────────────────────────

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function origemPermitida(origem: string | null): origem is string {
  if (!origem) return false;
  return ORIGENS_PERMITIDAS.includes(origem) || ORIGENS_REGEX.some((re) => re.test(origem));
}

function cabecalhosCors(origem: string): HeadersInit {
  return {
    "Access-Control-Allow-Origin": origem,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
}

function json(status: number, corpo: unknown, extra: HeadersInit = {}): Response {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...extra },
  });
}

let chaveHmac: CryptoKey | null = null;
async function hmac(valor: string): Promise<string> {
  chaveHmac ??= await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(SERVICE_ROLE_KEY),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const assinatura = await crypto.subtle.sign("HMAC", chaveHmac, new TextEncoder().encode(valor));
  return Array.from(new Uint8Array(assinatura), (b) => b.toString(16).padStart(2, "0")).join("");
}

function ipDoCliente(req: Request): string {
  return (
    req.headers.get("cf-connecting-ip") ??
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("x-real-ip") ??
    "desconhecido"
  );
}

/** Consome o limite; retorna segundos para tentar de novo se estourou, ou 0 se ok. */
async function consumirLimite(chave: string, lim: { max: number; janelaSeg: number }): Promise<number> {
  const { data, error } = await supabase.rpc("consumir_rate_limit", {
    p_chave: chave,
    p_max: lim.max,
    p_janela_seg: lim.janelaSeg,
  });
  if (error) throw error;
  if (data === true) return 0;
  const agora = Math.floor(Date.now() / 1000);
  return lim.janelaSeg - (agora % lim.janelaSeg) || 1;
}

function texto(v: unknown, max: number): string | null {
  if (typeof v !== "string") return null;
  const t = v.trim().replace(/[\u0000-\u001f\u007f]/g, "");
  return t ? t.slice(0, max) : null;
}

Deno.serve(async (req) => {
  const origem = req.headers.get("origin");
  if (!origemPermitida(origem)) {
    return json(403, { erro: "Origem não permitida." });
  }
  const cors = cabecalhosCors(origem);

  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return json(405, { erro: "Método não permitido." }, { ...cors, Allow: "POST, OPTIONS" });
  if (!(req.headers.get("content-type") ?? "").toLowerCase().startsWith("application/json")) {
    return json(415, { erro: "Envie JSON." }, cors);
  }

  // Lê o corpo com limite real de bytes (não confia no Content-Length).
  const bruto = await req.arrayBuffer();
  if (bruto.byteLength > MAX_CORPO_BYTES) return json(413, { erro: "Requisição muito grande." }, cors);

  let corpo: Record<string, unknown>;
  try {
    const parsed = JSON.parse(new TextDecoder().decode(bruto));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error();
    corpo = parsed;
  } catch {
    return json(400, { erro: "JSON inválido." }, cors);
  }

  try {
    // Rate limit por IP (conta toda tentativa, válida ou não). IP guardado só como HMAC.
    const ipHash = await hmac(ipDoCliente(req));
    let espera = await consumirLimite(`ip:${ipHash}`, LIMITES.ip);
    if (espera) {
      return json(429, { erro: "Muitas tentativas. Tente novamente em alguns minutos." }, { ...cors, "Retry-After": String(espera) });
    }

    // Anti-bot: honeypot preenchido ou formulário enviado rápido demais → finge sucesso, não grava.
    const tempo = Number(corpo.tempo_ms);
    if (texto(corpo.website, 200) || !Number.isFinite(tempo) || tempo < MIN_TEMPO_PREENCHIMENTO_MS) {
      return json(201, { ok: true }, cors);
    }

    // Validação.
    const erros: Record<string, string> = {};
    const nome = texto(corpo.nome, 200)?.replace(/\s+/g, " ") ?? "";
    if (nome.length < 2 || nome.length > 120) erros.nome = "Informe seu nome (2 a 120 caracteres).";

    const email = (texto(corpo.email, 300) ?? "").toLowerCase();
    if (email.length > 254 || !EMAIL_RE.test(email)) erros.email = "Informe um e-mail válido.";

    const pais = (texto(corpo.pais, 2) ?? "").toUpperCase();
    const telBruto = texto(corpo.telefone, 40) ?? "";
    const tel = /^[A-Z]{2}$/.test(pais)
      ? parsePhoneNumberFromString(telBruto, pais as Parameters<typeof parsePhoneNumberFromString>[1])
      : undefined;
    if (!tel || !tel.isValid()) erros.telefone = "Informe um telefone válido.";

    if (corpo.consentimento !== true) erros.consentimento = "É preciso autorizar o contato.";

    if (Object.keys(erros).length) return json(400, { erro: "Dados inválidos.", campos: erros }, cors);

    // Limites por e-mail e global (só para envios válidos).
    espera = await consumirLimite(`email:${await hmac(email)}`, LIMITES.email);
    if (!espera) espera = await consumirLimite("global", LIMITES.global);
    if (espera) {
      return json(429, { erro: "Muitas tentativas. Tente novamente mais tarde." }, { ...cors, "Retry-After": String(espera) });
    }

    const rastreio: Record<string, unknown> =
      corpo.rastreio && typeof corpo.rastreio === "object" && !Array.isArray(corpo.rastreio)
        ? (corpo.rastreio as Record<string, unknown>)
        : {};
    const linha: Record<string, string | null> = {
      nome,
      email,
      telefone: tel!.number, // E.164
      pais: tel!.country ?? pais,
      consentimento_em: new Date().toISOString(),
      user_agent: texto(req.headers.get("user-agent"), 500),
    };
    for (const campo of CAMPOS_RASTREIO) linha[campo] = texto(rastreio[campo], 500);

    const { error } = await supabase.from("leads").insert(linha);
    if (error) throw error;

    return json(201, { ok: true }, cors);
  } catch (e) {
    console.error("enviar-contato:", e instanceof Error ? e.message : e);
    return json(500, { erro: "Não foi possível enviar agora. Tente novamente." }, cors);
  }
});
