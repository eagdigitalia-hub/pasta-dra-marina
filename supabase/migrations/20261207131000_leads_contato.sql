-- Leads do formulário "Entre em contato" do site da Dra. Marina.
-- Gravação SOMENTE pela Edge Function `enviar-contato` (service role).
-- anon/authenticated não têm nenhum acesso: RLS ligado e forçado, sem policies, e grants revogados.

create table public.leads (
  id               uuid primary key default gen_random_uuid(),
  created_at       timestamptz not null default now(),
  nome             text not null check (char_length(nome) between 2 and 120),
  email            text not null check (char_length(email) <= 254
                                        and email = lower(email)
                                        and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  telefone         text not null check (telefone ~ '^\+[1-9][0-9]{7,14}$'),
  pais             char(2) not null check (pais ~ '^[A-Z]{2}$'),
  consentimento_em timestamptz not null,
  utm_source       text check (char_length(utm_source)   <= 500),
  utm_medium       text check (char_length(utm_medium)   <= 500),
  utm_campaign     text check (char_length(utm_campaign) <= 500),
  utm_term         text check (char_length(utm_term)     <= 500),
  utm_content      text check (char_length(utm_content)  <= 500),
  gclid            text check (char_length(gclid)        <= 500),
  fbclid           text check (char_length(fbclid)       <= 500),
  referrer         text check (char_length(referrer)     <= 500),
  landing_page     text check (char_length(landing_page) <= 500),
  user_agent       text check (char_length(user_agent)   <= 500)
);

comment on table public.leads is 'Contatos enviados pelo modal do site. Escrita apenas via Edge Function enviar-contato.';

create index leads_created_at_idx on public.leads (created_at desc);

-- Contadores de rate limit (janela fixa). A chave nunca contém IP cru: só HMAC.
create table public.lead_rate_limits (
  chave    text        not null,
  janela   timestamptz not null,
  contagem integer     not null default 1,
  primary key (chave, janela)
);

create index lead_rate_limits_janela_idx on public.lead_rate_limits (janela);

-- RLS: ligado e forçado, sem nenhuma policy = nega tudo para anon/authenticated.
alter table public.leads            enable row level security;
alter table public.leads            force  row level security;
alter table public.lead_rate_limits enable row level security;
alter table public.lead_rate_limits force  row level security;

-- Defesa extra: mesmo que alguém crie uma policy por engano, sem grant não há acesso.
revoke all on table public.leads            from anon, authenticated;
revoke all on table public.lead_rate_limits from anon, authenticated;

-- Consome 1 unidade do limite `p_max` na janela atual de `p_janela_seg` segundos.
-- Retorna true se ainda está dentro do limite. Atômico (upsert).
create or replace function public.consumir_rate_limit(p_chave text, p_max integer, p_janela_seg integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_janela   timestamptz;
  v_contagem integer;
begin
  if p_chave is null or p_max < 1 or p_janela_seg < 1 then
    raise exception 'parametros invalidos';
  end if;

  v_janela := to_timestamp(floor(extract(epoch from now()) / p_janela_seg) * p_janela_seg);

  insert into public.lead_rate_limits as r (chave, janela, contagem)
  values (p_chave, v_janela, 1)
  on conflict (chave, janela) do update set contagem = r.contagem + 1
  returning r.contagem into v_contagem;

  return v_contagem <= p_max;
end;
$$;

revoke execute on function public.consumir_rate_limit(text, integer, integer) from public, anon, authenticated;
grant  execute on function public.consumir_rate_limit(text, integer, integer) to service_role;

-- Limpeza diária dos contadores antigos.
create extension if not exists pg_cron;

select cron.schedule(
  'limpar-lead-rate-limits',
  '17 3 * * *',
  $$delete from public.lead_rate_limits where janela < now() - interval '2 days'$$
);
