-- Comunidade da Picada (fase 1): perfis, publicações com fotos, gostos e denúncias.
-- Correr UMA vez no Supabase: SQL Editor → New query → colar tudo → Run.
-- Pode voltar a correr-se sem estragar nada (tudo é "if not exists" / "or replace").
--
-- Segurança: o site só tem a chave pública "anon". Tudo o que alguém pode ler ou escrever
-- é decidido aqui, pelas regras RLS. Ninguém consegue mudar contadores, esconder/mostrar
-- publicações nem escrever em nome de outra pessoa.
--
-- Moderação: o dono do projeto vê e apaga tudo no painel do Supabase (Table Editor).
-- Uma publicação com 3 denúncias de pessoas diferentes fica escondida automaticamente
-- até alguém a rever (pôr "oculto" = false e "denuncias" = 0 no painel).

-- ---------------------------------------------------------------- perfis
create table if not exists public.perfis (
  id               uuid primary key references auth.users (id) on delete cascade,
  nome_utilizador  text not null unique
                   check (nome_utilizador ~ '^[a-z0-9_.]{3,20}$')
                   check (nome_utilizador not in ('admin', 'picada', 'comunidade', 'entrar', 'perfil', 'moderacao', 'suporte', 'ajuda')),
  nome             text check (char_length(nome) <= 40),
  bio              text check (char_length(bio) <= 300),
  regiao           text check (char_length(regiao) <= 40),
  foto             text check (foto ~ '^[0-9a-f-]{36}/[a-z0-9-]{6,60}\.(jpg|webp)$'),
  criado_em        timestamptz not null default now()
);

alter table public.perfis enable row level security;

drop policy if exists "perfis: todos leem" on public.perfis;
create policy "perfis: todos leem" on public.perfis for select to anon, authenticated using (true);

drop policy if exists "perfis: cria o seu" on public.perfis;
create policy "perfis: cria o seu" on public.perfis for insert to authenticated
  with check (id = (select auth.uid()) and (foto is null or foto like (select auth.uid())::text || '/%'));

drop policy if exists "perfis: muda o seu" on public.perfis;
create policy "perfis: muda o seu" on public.perfis for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()) and (foto is null or foto like (select auth.uid())::text || '/%'));

revoke all on public.perfis from anon, authenticated;
grant select on public.perfis to anon, authenticated;
grant insert (id, nome_utilizador, nome, bio, regiao, foto) on public.perfis to authenticated;
grant update (nome_utilizador, nome, bio, regiao, foto) on public.perfis to authenticated;

-- ---------------------------------------------------------------- publicações
create table if not exists public.publicacoes (
  id             bigint generated always as identity primary key,
  autor          uuid not null references public.perfis (id) on delete cascade,
  criado_em      timestamptz not null default now(),
  texto          text check (char_length(texto) <= 1000),
  fotos          text[] not null default '{}' check (cardinality(fotos) <= 4),
  -- pesqueiro fica vazio quando a pessoa só quer mostrar a região (pesqueiro "secreto")
  pesqueiro      text check (pesqueiro ~ '^[a-z0-9-]{2,40}$'),
  regiao         text not null check (char_length(regiao) between 2 and 40),
  data           date not null,
  hora           smallint check (hora between 0 and 23),
  modalidade     text check (modalidade in ('costa', 'barco', 'estuario', 'submarina')),
  especie        text check (char_length(especie) between 1 and 40),
  quantidade     smallint not null default 1 check (quantidade between 0 and 50),
  maior_cm       smallint check (maior_cm between 1 and 300),
  isco           text check (char_length(isco) <= 40),
  nota_prevista  smallint check (nota_prevista between 0 and 100),
  gostos         integer not null default 0,
  denuncias      integer not null default 0,
  oculto         boolean not null default false,
  constraint com_peixe_tem_especie check (quantidade = 0 or especie is not null),
  constraint data_recente check (data <= (criado_em at time zone 'Europe/Lisbon')::date
                                 and data >= (criado_em at time zone 'Europe/Lisbon')::date - 30)
);

create index if not exists publicacoes_recentes  on public.publicacoes (criado_em desc) where not oculto;
create index if not exists publicacoes_pesqueiro on public.publicacoes (pesqueiro, criado_em desc) where not oculto;
create index if not exists publicacoes_autor     on public.publicacoes (autor, criado_em desc);
create index if not exists publicacoes_especie   on public.publicacoes (especie, criado_em desc) where not oculto;
create index if not exists publicacoes_regiao    on public.publicacoes (regiao, criado_em desc) where not oculto;

-- as fotos têm de estar na pasta da própria pessoa: <id-da-pessoa>/<nome>.jpg
create or replace function public.fotos_validas(f text[], dono uuid) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(bool_and(x ~ ('^' || dono::text || '/[a-z0-9-]{6,60}\.(jpg|webp)$')), true)
  from unnest(f) as x
$$;

alter table public.publicacoes enable row level security;

drop policy if exists "publicacoes: le visiveis" on public.publicacoes;
create policy "publicacoes: le visiveis" on public.publicacoes for select to anon, authenticated
  using (not oculto or autor = (select auth.uid()));

drop policy if exists "publicacoes: publica as suas" on public.publicacoes;
create policy "publicacoes: publica as suas" on public.publicacoes for insert to authenticated
  with check (autor = (select auth.uid()) and public.fotos_validas(fotos, (select auth.uid())));

drop policy if exists "publicacoes: edita o texto das suas" on public.publicacoes;
create policy "publicacoes: edita o texto das suas" on public.publicacoes for update to authenticated
  using (autor = (select auth.uid())) with check (autor = (select auth.uid()));

drop policy if exists "publicacoes: apaga as suas" on public.publicacoes;
create policy "publicacoes: apaga as suas" on public.publicacoes for delete to authenticated
  using (autor = (select auth.uid()));

revoke all on public.publicacoes from anon, authenticated;
grant select on public.publicacoes to anon, authenticated;
grant insert (autor, texto, fotos, pesqueiro, regiao, data, hora, modalidade, especie, quantidade, maior_cm, isco, nota_prevista)
  on public.publicacoes to authenticated;
grant update (texto) on public.publicacoes to authenticated;
grant delete on public.publicacoes to authenticated;

-- limite contra abuso: 20 publicações por pessoa em 24 h
create or replace function public.limite_publicacoes() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.publicacoes
      where autor = new.autor and criado_em > now() - interval '24 hours') >= 20 then
    raise exception 'Chegaste ao limite de 20 publicações por dia.';
  end if;
  return new;
end $$;
drop trigger if exists limite_publicacoes on public.publicacoes;
create trigger limite_publicacoes before insert on public.publicacoes
  for each row execute function public.limite_publicacoes();

-- ---------------------------------------------------------------- gostos
create table if not exists public.gostos (
  publicacao  bigint not null references public.publicacoes (id) on delete cascade,
  utilizador  uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  criado_em   timestamptz not null default now(),
  primary key (publicacao, utilizador)
);
create index if not exists gostos_utilizador on public.gostos (utilizador);

alter table public.gostos enable row level security;

drop policy if exists "gostos: le os seus" on public.gostos;
create policy "gostos: le os seus" on public.gostos for select to authenticated
  using (utilizador = (select auth.uid()));
drop policy if exists "gostos: da o seu" on public.gostos;
create policy "gostos: da o seu" on public.gostos for insert to authenticated
  with check (utilizador = (select auth.uid()));
drop policy if exists "gostos: tira o seu" on public.gostos;
create policy "gostos: tira o seu" on public.gostos for delete to authenticated
  using (utilizador = (select auth.uid()));

revoke all on public.gostos from anon, authenticated;
grant select, delete on public.gostos to authenticated;
grant insert (publicacao, utilizador) on public.gostos to authenticated;

create or replace function public.conta_gostos() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    update public.publicacoes set gostos = gostos + 1 where id = new.publicacao;
  else
    update public.publicacoes set gostos = greatest(gostos - 1, 0) where id = old.publicacao;
  end if;
  return null;
end $$;
drop trigger if exists conta_gostos on public.gostos;
create trigger conta_gostos after insert or delete on public.gostos
  for each row execute function public.conta_gostos();

-- ---------------------------------------------------------------- denúncias
create table if not exists public.denuncias (
  publicacao  bigint not null references public.publicacoes (id) on delete cascade,
  utilizador  uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  motivo      text not null check (motivo in ('spam', 'ofensivo', 'ilegal', 'falso', 'outro')),
  criado_em   timestamptz not null default now(),
  primary key (publicacao, utilizador)
);

alter table public.denuncias enable row level security;

drop policy if exists "denuncias: faz a sua" on public.denuncias;
create policy "denuncias: faz a sua" on public.denuncias for insert to authenticated
  with check (utilizador = (select auth.uid()));

revoke all on public.denuncias from anon, authenticated;
grant insert (publicacao, utilizador, motivo) on public.denuncias to authenticated;

create or replace function public.conta_denuncias() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select autor from public.publicacoes where id = new.publicacao) = new.utilizador then
    raise exception 'Não podes denunciar a tua própria publicação.';
  end if;
  if (select count(*) from public.denuncias
      where utilizador = new.utilizador and criado_em > now() - interval '24 hours') >= 30 then
    raise exception 'Demasiadas denúncias hoje.';
  end if;
  update public.publicacoes
     set denuncias = denuncias + 1,
         oculto = oculto or denuncias + 1 >= 3
   where id = new.publicacao;
  return new;
end $$;
drop trigger if exists conta_denuncias on public.denuncias;
create trigger conta_denuncias before insert on public.denuncias
  for each row execute function public.conta_denuncias();

-- ---------------------------------------------------------------- fotos (Storage)
-- Pasta pública "fotos": qualquer pessoa vê; cada pessoa só envia e apaga na sua pasta.
-- As fotos são reduzidas no telemóvel antes de enviar (máx. ~1600 px, sem dados de localização).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', true, 1572864, array['image/jpeg', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 1572864,
  allowed_mime_types = array['image/jpeg', 'image/webp'];

drop policy if exists "fotos: envia para a sua pasta" on storage.objects;
create policy "fotos: envia para a sua pasta" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "fotos: ve a sua pasta" on storage.objects;
create policy "fotos: ve a sua pasta" on storage.objects for select to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "fotos: apaga as suas" on storage.objects;
create policy "fotos: apaga as suas" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ---------------------------------------------------------------- apagar a conta
-- O site apaga primeiro as fotos da pessoa (pela API de Storage) e depois chama isto,
-- que apaga a conta; o perfil, as publicações, os gostos e as denúncias vão atrás.
create or replace function public.apagar_conta() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sem sessão.'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.apagar_conta() from public, anon;
grant execute on function public.apagar_conta() to authenticated;
