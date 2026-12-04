-- Comunidade da Picada: perfis, publicações com fotos, gostos, comentários, fórum, notificações e denúncias.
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
                   check (nome_utilizador not in ('admin', 'picada', 'comunidade', 'entrar', 'perfil', 'moderacao', 'suporte', 'ajuda', 'forum')),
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
  comentarios    integer not null default 0,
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

-- ---------------------------------------------------------------- fórum: tópicos
-- Conversas por secção. Um tópico pode falar de um pesqueiro e/ou de uma espécie:
-- aparece então na página desse pesqueiro e ao lado das capturas dessa espécie.
-- "fixo" e "fechado" só se mudam no painel (moderação).
alter table public.publicacoes add column if not exists comentarios integer not null default 0;

create table if not exists public.topicos (
  id                bigint generated always as identity primary key,
  autor             uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  criado_em         timestamptz not null default now(),
  seccao            text not null check (seccao in ('conversa', 'tecnicas', 'material', 'pesqueiros', 'saidas', 'regras')),
  titulo            text not null check (char_length(titulo) between 5 and 120),
  texto             text not null check (char_length(texto) between 1 and 5000),
  regiao            text check (char_length(regiao) between 2 and 40),
  pesqueiro         text check (pesqueiro ~ '^[a-z0-9-]{2,40}$'),
  especie           text check (char_length(especie) between 1 and 40),
  fotos             text[] not null default '{}' check (cardinality(fotos) <= 4),
  respostas         integer not null default 0,
  ultima_atividade  timestamptz not null default now(),
  editado_em        timestamptz,
  denuncias         integer not null default 0,
  oculto            boolean not null default false,
  fixo              boolean not null default false,
  fechado           boolean not null default false
);

create index if not exists topicos_recentes  on public.topicos (fixo desc, ultima_atividade desc) where not oculto;
create index if not exists topicos_seccao    on public.topicos (seccao, ultima_atividade desc) where not oculto;
create index if not exists topicos_pesqueiro on public.topicos (pesqueiro, ultima_atividade desc) where not oculto;
create index if not exists topicos_especie   on public.topicos (especie, ultima_atividade desc) where not oculto;
create index if not exists topicos_autor     on public.topicos (autor, criado_em desc);

alter table public.topicos enable row level security;

drop policy if exists "topicos: le visiveis" on public.topicos;
create policy "topicos: le visiveis" on public.topicos for select to anon, authenticated
  using (not oculto or autor = (select auth.uid()));

drop policy if exists "topicos: abre os seus" on public.topicos;
create policy "topicos: abre os seus" on public.topicos for insert to authenticated
  with check (autor = (select auth.uid()) and public.fotos_validas(fotos, (select auth.uid())));

drop policy if exists "topicos: edita os seus" on public.topicos;
create policy "topicos: edita os seus" on public.topicos for update to authenticated
  using (autor = (select auth.uid())) with check (autor = (select auth.uid()));

drop policy if exists "topicos: apaga os seus" on public.topicos;
create policy "topicos: apaga os seus" on public.topicos for delete to authenticated
  using (autor = (select auth.uid()));

revoke all on public.topicos from anon, authenticated;
grant select on public.topicos to anon, authenticated;
grant insert (autor, seccao, titulo, texto, regiao, pesqueiro, especie, fotos) on public.topicos to authenticated;
grant update (titulo, texto) on public.topicos to authenticated;
grant delete on public.topicos to authenticated;

-- limite contra abuso: 10 tópicos por pessoa em 24 h
create or replace function public.limite_topicos() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.topicos
      where autor = new.autor and criado_em > now() - interval '24 hours') >= 10 then
    raise exception 'Chegaste ao limite de 10 tópicos por dia.';
  end if;
  return new;
end $$;
drop trigger if exists limite_topicos on public.topicos;
create trigger limite_topicos before insert on public.topicos
  for each row execute function public.limite_topicos();

-- marca "editado" quando o título ou o texto mudam
create or replace function public.marca_editado() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.editado_em := now();
  return new;
end $$;
drop trigger if exists marca_editado on public.topicos;
create trigger marca_editado before update of titulo, texto on public.topicos
  for each row when (old.titulo is distinct from new.titulo or old.texto is distinct from new.texto)
  execute function public.marca_editado();

-- ---------------------------------------------------------------- comentários
-- Servem para as duas coisas: comentar uma captura ou responder num tópico do fórum.
create table if not exists public.comentarios (
  id          bigint generated always as identity primary key,
  autor       uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  criado_em   timestamptz not null default now(),
  publicacao  bigint references public.publicacoes (id) on delete cascade,
  topico      bigint references public.topicos (id) on delete cascade,
  texto       text not null check (char_length(texto) between 1 and 2000),
  editado_em  timestamptz,
  denuncias   integer not null default 0,
  oculto      boolean not null default false,
  constraint um_destino check (num_nonnulls(publicacao, topico) = 1)
);

create index if not exists comentarios_publicacao on public.comentarios (publicacao, id) where publicacao is not null;
create index if not exists comentarios_topico     on public.comentarios (topico, id) where topico is not null;
create index if not exists comentarios_autor      on public.comentarios (autor, criado_em desc);

alter table public.comentarios enable row level security;

drop policy if exists "comentarios: le visiveis" on public.comentarios;
create policy "comentarios: le visiveis" on public.comentarios for select to anon, authenticated
  using (not oculto or autor = (select auth.uid()));

drop policy if exists "comentarios: escreve os seus" on public.comentarios;
create policy "comentarios: escreve os seus" on public.comentarios for insert to authenticated
  with check (autor = (select auth.uid()));

drop policy if exists "comentarios: edita os seus" on public.comentarios;
create policy "comentarios: edita os seus" on public.comentarios for update to authenticated
  using (autor = (select auth.uid())) with check (autor = (select auth.uid()));

drop policy if exists "comentarios: apaga os seus" on public.comentarios;
create policy "comentarios: apaga os seus" on public.comentarios for delete to authenticated
  using (autor = (select auth.uid()));

revoke all on public.comentarios from anon, authenticated;
grant select on public.comentarios to anon, authenticated;
grant insert (autor, publicacao, topico, texto) on public.comentarios to authenticated;
grant update (texto) on public.comentarios to authenticated;
grant delete on public.comentarios to authenticated;

drop trigger if exists marca_editado on public.comentarios;
create trigger marca_editado before update of texto on public.comentarios
  for each row when (old.texto is distinct from new.texto)
  execute function public.marca_editado();

-- antes de comentar: o destino tem de estar visível (e o tópico aberto); 60 comentários por dia
create or replace function public.antes_de_comentar() returns trigger
language plpgsql security definer set search_path = '' as $$
declare escondido boolean; fechado_ boolean;
begin
  if new.publicacao is not null then
    select oculto into escondido from public.publicacoes where id = new.publicacao;
    if escondido is null or escondido then raise exception 'Esta publicação já não aceita comentários.'; end if;
  else
    select oculto, fechado into escondido, fechado_ from public.topicos where id = new.topico;
    if escondido is null or escondido then raise exception 'Este tópico já não aceita respostas.'; end if;
    if fechado_ then raise exception 'Este tópico está fechado.'; end if;
  end if;
  if (select count(*) from public.comentarios
      where autor = new.autor and criado_em > now() - interval '24 hours') >= 60 then
    raise exception 'Chegaste ao limite de 60 comentários por dia.';
  end if;
  return new;
end $$;
drop trigger if exists antes_de_comentar on public.comentarios;
create trigger antes_de_comentar before insert on public.comentarios
  for each row execute function public.antes_de_comentar();

-- contadores: comentários visíveis de cada captura e respostas de cada tópico
create or replace function public.conta_comentarios() returns trigger
language plpgsql security definer set search_path = '' as $$
declare d integer := 0; r record;
begin
  if tg_op = 'INSERT' then r := new; d := case when new.oculto then 0 else 1 end;
  elsif tg_op = 'DELETE' then r := old; d := case when old.oculto then 0 else -1 end;
  else r := new; d := case when old.oculto = new.oculto then 0 when new.oculto then -1 else 1 end;
  end if;
  if d = 0 then return null; end if;
  if r.publicacao is not null then
    update public.publicacoes set comentarios = greatest(comentarios + d, 0) where id = r.publicacao;
  else
    update public.topicos
       set respostas = greatest(respostas + d, 0),
           ultima_atividade = case when tg_op = 'INSERT' then now() else ultima_atividade end
     where id = r.topico;
  end if;
  return null;
end $$;
drop trigger if exists conta_comentarios on public.comentarios;
create trigger conta_comentarios after insert or delete or update of oculto on public.comentarios
  for each row execute function public.conta_comentarios();

-- ---------------------------------------------------------------- denúncias no fórum
create table if not exists public.denuncias_forum (
  id          bigint generated always as identity primary key,
  topico      bigint references public.topicos (id) on delete cascade,
  comentario  bigint references public.comentarios (id) on delete cascade,
  utilizador  uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  motivo      text not null check (motivo in ('spam', 'ofensivo', 'ilegal', 'falso', 'outro')),
  criado_em   timestamptz not null default now(),
  constraint um_alvo check (num_nonnulls(topico, comentario) = 1),
  unique (topico, utilizador),
  unique (comentario, utilizador)
);

alter table public.denuncias_forum enable row level security;

drop policy if exists "denuncias_forum: faz a sua" on public.denuncias_forum;
create policy "denuncias_forum: faz a sua" on public.denuncias_forum for insert to authenticated
  with check (utilizador = (select auth.uid()));

revoke all on public.denuncias_forum from anon, authenticated;
grant insert (topico, comentario, utilizador, motivo) on public.denuncias_forum to authenticated;

create or replace function public.conta_denuncias_forum() returns trigger
language plpgsql security definer set search_path = '' as $$
declare dono uuid;
begin
  dono := case when new.topico is not null
               then (select autor from public.topicos where id = new.topico)
               else (select autor from public.comentarios where id = new.comentario) end;
  if dono = new.utilizador then raise exception 'Não podes denunciar o que tu escreveste.'; end if;
  if (select count(*) from public.denuncias where utilizador = new.utilizador and criado_em > now() - interval '24 hours')
   + (select count(*) from public.denuncias_forum where utilizador = new.utilizador and criado_em > now() - interval '24 hours') >= 30 then
    raise exception 'Demasiadas denúncias hoje.';
  end if;
  if new.topico is not null then
    update public.topicos set denuncias = denuncias + 1, oculto = oculto or denuncias + 1 >= 3 where id = new.topico;
  else
    update public.comentarios set denuncias = denuncias + 1, oculto = oculto or denuncias + 1 >= 3 where id = new.comentario;
  end if;
  return new;
end $$;
drop trigger if exists conta_denuncias_forum on public.denuncias_forum;
create trigger conta_denuncias_forum before insert on public.denuncias_forum
  for each row execute function public.conta_denuncias_forum();

-- ---------------------------------------------------------------- notificações
-- Avisam quando alguém comenta uma captura tua, responde a um tópico teu, te menciona
-- com @nome ou gosta de uma captura tua. Criadas só pelo servidor (gatilhos abaixo);
-- cada pessoa só vê, marca como lidas e apaga as suas. Apagam-se sozinhas ao fim de 90 dias.
create table if not exists public.notificacoes (
  id            bigint generated always as identity primary key,
  destinatario  uuid not null references public.perfis (id) on delete cascade,
  ator          uuid not null references public.perfis (id) on delete cascade,
  tipo          text not null check (tipo in ('comentario', 'resposta', 'mencao', 'gosto')),
  publicacao    bigint references public.publicacoes (id) on delete cascade,
  topico        bigint references public.topicos (id) on delete cascade,
  comentario    bigint references public.comentarios (id) on delete cascade,
  criado_em     timestamptz not null default now(),
  lida          boolean not null default false
);
create index if not exists notificacoes_destinatario on public.notificacoes (destinatario, id desc);
create index if not exists notificacoes_por_ler on public.notificacoes (destinatario) where not lida;
-- um gosto só avisa uma vez, mesmo que a pessoa tire e volte a pôr
create unique index if not exists notificacoes_gosto_unico on public.notificacoes (destinatario, ator, publicacao) where tipo = 'gosto';

alter table public.notificacoes enable row level security;

drop policy if exists "notificacoes: le as suas" on public.notificacoes;
create policy "notificacoes: le as suas" on public.notificacoes for select to authenticated
  using (destinatario = (select auth.uid()));
drop policy if exists "notificacoes: marca as suas" on public.notificacoes;
create policy "notificacoes: marca as suas" on public.notificacoes for update to authenticated
  using (destinatario = (select auth.uid())) with check (destinatario = (select auth.uid()));
drop policy if exists "notificacoes: apaga as suas" on public.notificacoes;
create policy "notificacoes: apaga as suas" on public.notificacoes for delete to authenticated
  using (destinatario = (select auth.uid()));

revoke all on public.notificacoes from anon, authenticated;
grant select, delete on public.notificacoes to authenticated;
grant update (lida) on public.notificacoes to authenticated;

create or replace function public.notifica(dest uuid, quem uuid, tipo_ text, pub bigint, top bigint, com bigint) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if dest is null or dest = quem then return; end if;
  insert into public.notificacoes (destinatario, ator, tipo, publicacao, topico, comentario)
  values (dest, quem, tipo_, pub, top, com) on conflict do nothing;
  delete from public.notificacoes where destinatario = dest and criado_em < now() - interval '90 days';
end $$;
revoke all on function public.notifica(uuid, uuid, text, bigint, bigint, bigint) from public, anon, authenticated;

-- quem foi mencionado com @nome num texto (no máximo 5 por texto, contra abusos)
create or replace function public.mencoes(t text) returns setof uuid
language sql stable set search_path = '' as $$
  select p.id from public.perfis p
  -- "@duarte." no fim de uma frase: experimenta também sem os pontos finais
  where p.nome_utilizador in (select x from regexp_matches(t, '(?:^|[\s(])@([a-z0-9_.]{3,20})', 'g') as m,
                              lateral (values (m[1]), (rtrim(m[1], '.'))) as v(x))
  limit 5
$$;
revoke all on function public.mencoes(text) from public, anon, authenticated;

create or replace function public.notifica_comentario() returns trigger
language plpgsql security definer set search_path = '' as $$
declare dono uuid; m uuid;
begin
  dono := case when new.publicacao is not null
               then (select autor from public.publicacoes where id = new.publicacao)
               else (select autor from public.topicos where id = new.topico) end;
  perform public.notifica(dono, new.autor, case when new.publicacao is not null then 'comentario' else 'resposta' end,
                          new.publicacao, new.topico, new.id);
  for m in select * from public.mencoes(new.texto) loop
    if m is distinct from dono then perform public.notifica(m, new.autor, 'mencao', new.publicacao, new.topico, new.id); end if;
  end loop;
  return null;
end $$;
drop trigger if exists notifica_comentario on public.comentarios;
create trigger notifica_comentario after insert on public.comentarios
  for each row execute function public.notifica_comentario();

create or replace function public.notifica_topico() returns trigger
language plpgsql security definer set search_path = '' as $$
declare m uuid;
begin
  for m in select * from public.mencoes(new.texto) loop
    perform public.notifica(m, new.autor, 'mencao', null, new.id, null);
  end loop;
  return null;
end $$;
drop trigger if exists notifica_topico on public.topicos;
create trigger notifica_topico after insert on public.topicos
  for each row execute function public.notifica_topico();

create or replace function public.notifica_gosto() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.notifica((select autor from public.publicacoes where id = new.publicacao), new.utilizador, 'gosto', new.publicacao, null, null);
  return null;
end $$;
drop trigger if exists notifica_gosto on public.gostos;
create trigger notifica_gosto after insert on public.gostos
  for each row execute function public.notifica_gosto();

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
-- que apaga a conta; o perfil, as publicações, os tópicos, os comentários, os gostos e as
-- denúncias vão atrás.
create or replace function public.apagar_conta() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sem sessão.'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.apagar_conta() from public, anon;
grant execute on function public.apagar_conta() to authenticated;
