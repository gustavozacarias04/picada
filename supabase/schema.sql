-- Registo de capturas do Dia de Pesca (Supabase / PostgreSQL)
-- Correr uma vez no Supabase: SQL Editor → New query → colar → Run.
-- Sem contas de utilizador: o público pode inserir e ler; só o dono do projeto
-- (no painel do Supabase) pode esconder registos (coluna "oculto") ou apagá-los.
-- Não há texto livre, para não ser preciso moderar comentários.

create table if not exists public.capturas (
  id            bigint generated always as identity primary key,
  criado_em     timestamptz not null default now(),
  pesqueiro     text     not null check (pesqueiro ~ '^[a-z-]{2,40}$'),
  data          date     not null check (data between current_date - 7 and current_date),
  hora          smallint not null check (hora between 0 and 23),
  modalidade    text     not null check (modalidade in ('costa', 'barco', 'estuario', 'submarina')),
  especie       text     not null check (char_length(especie) between 1 and 40),
  quantidade    smallint not null check (quantidade between 0 and 50),
  maior_cm      smallint check (maior_cm between 1 and 300),
  isco          text     check (char_length(isco) <= 40),
  nota_prevista smallint check (nota_prevista between 0 and 100),
  oculto        boolean  not null default false
);

create index if not exists capturas_pesqueiro_data on public.capturas (pesqueiro, data desc);
create index if not exists capturas_data on public.capturas (data desc);

alter table public.capturas enable row level security;

-- qualquer pessoa pode registar (nunca já escondido)
drop policy if exists "registar capturas" on public.capturas;
create policy "registar capturas" on public.capturas
  for insert to anon with check (oculto = false);

-- qualquer pessoa pode ler as capturas visíveis
drop policy if exists "ler capturas visiveis" on public.capturas;
create policy "ler capturas visiveis" on public.capturas
  for select to anon using (oculto = false);

grant select, insert on public.capturas to anon;
grant usage on sequence public.capturas_id_seq to anon;

-- Limite simples contra abuso: no máximo 300 registos por hora no total.
create or replace function public.limite_capturas() returns trigger language plpgsql as $$
begin
  if (select count(*) from public.capturas where criado_em > now() - interval '1 hour') >= 300 then
    raise exception 'Demasiados registos nesta hora, tente mais tarde.';
  end if;
  return new;
end $$;
drop trigger if exists limite_capturas on public.capturas;
create trigger limite_capturas before insert on public.capturas
  for each row execute function public.limite_capturas();
