# Ligar a Comunidade (Supabase)

A comunidade (perfis, publicações com fotos, comentários, fórum, notificações, gostos e denúncias) já está no site, mas escondida.
Aparece sozinha quando o `SITE.supabase` em `js/config.js` tiver o URL e a chave pública.
Leva uns 20 minutos, quase tudo cliques.

## 1. Criar o projeto
1. Em <https://supabase.com> cria conta e carrega em **New project**.
2. Região: **West EU (Ireland)** ou **Central EU (Frankfurt)**. Ficar na UE ajuda com o RGPD.
3. Guarda a palavra-passe da base de dados num sítio seguro. Não é precisa no site.

## 2. Criar as tabelas e as regras de segurança
1. Abre **SQL Editor → New query**.
2. Cola todo o conteúdo de `supabase/comunidade.sql`.
3. Carrega em **Run**. Deve aparecer "Success". Pode correr-se outra vez sem estragar nada.

> O `supabase/schema.sql` é o registo anónimo antigo e já não é preciso.

## 3. Entrada por email e Google
Em **Authentication → URL Configuration**:
- **Site URL:** `https://gustavozacarias04.github.io/picada/`
- **Redirect URLs:** acrescenta `https://gustavozacarias04.github.io/picada/entrar/`
  - quando houver domínio, acrescenta também `https://picada.pt/entrar/`

Em **Authentication → Sign In / Providers**:
- **Email:** ligado. É o "link de entrada", sem palavra-passe.
- **Google:** liga e cola o *Client ID* e o *Client Secret*. Para os obter:
  1. Em <https://console.cloud.google.com> cria um projeto.
  2. Vai a **APIs e serviços → Ecrã de consentimento OAuth**: tipo Externo, nome "Picada", o teu email.
  3. Vai a **Credenciais → Criar credenciais → ID de cliente OAuth → Aplicação Web**.
  4. Em **URIs de redirecionamento autorizados**, cola o *Callback URL* que o Supabase mostra na página do Google (algo como `https://xxxx.supabase.co/auth/v1/callback`).

**Importante (emails):** o servidor de email que vem com o Supabase só manda meia dúzia de emails por hora. Serve para testar, não para o público. Antes de abrir a toda a gente:
1. Cria conta grátis em <https://resend.com>, que manda 3000 emails por mês.
2. Em **Project Settings → Authentication → SMTP Settings**, põe os dados do Resend.

Opcional: em **Authentication → Email Templates → Magic Link**, muda o texto para português, por exemplo "Carrega aqui para entrares na Picada".

## 4. Pôr as chaves no site
Em **Project Settings → API Keys**, copia:
- o **Project URL** (`https://xxxx.supabase.co`);
- a chave **publishable** (ou **anon**). Esta é pública, fica no browser de toda a gente, e a segurança está nas regras do passo 2.

**Nunca** copies a chave `service_role`/`secret`.

Depois cola os dois valores em `js/config.js`:

```js
supabase: { url: 'https://xxxx.supabase.co', anonKey: 'a-chave-publica' },
```

Também podes mandar-mos e eu ponho-os e publico.

## Moderação
No painel, o **Table Editor** mostra tudo:
- **publicacoes** (capturas), **topicos** (fórum) e **comentarios** (comentários nas capturas e respostas no fórum).
- Qualquer uma destas com 3 denúncias de pessoas diferentes fica com `oculto = true` e deixa de aparecer.
- Para a voltar a mostrar, põe `oculto = false` e `denuncias = 0`. Para a tirar de vez, apaga a linha.
- Os motivos das denúncias estão nas tabelas **denuncias** (capturas) e **denuncias_forum** (tópicos e comentários).

Só no painel:
- **Fixar um tópico** no topo do fórum (por exemplo, regras ou boas-vindas): em **topicos**, põe `fixo = true`.
- **Fechar um tópico** a novas respostas: põe `fechado = true`.

Limites contra abuso, por pessoa e por dia: 20 publicações, 10 tópicos, 60 comentários e 30 denúncias.

As **notificações** (comentários nas tuas capturas, respostas aos teus tópicos, menções com @nome e gostos) são criadas pelo próprio servidor, ficam na tabela **notificacoes** e apagam-se sozinhas ao fim de 90 dias. Não é preciso fazer nada.
- Para apagar uma conta, vai a **Authentication → Users → Delete user**. Apaga também o perfil, as publicações, os tópicos e os comentários.

## Custos
O plano grátis dá:
- 500 MB de base de dados;
- 1 GB de fotos, cerca de 5000 fotos, porque são reduzidas para ~200 KB no telemóvel;
- 50 000 utilizadores ativos por mês.

Projetos grátis sem uso durante 7 dias ficam em pausa. Com visitas diárias isso não acontece.

## Testar sem servidor
Em localhost, abre qualquer página com `?mock` no fim do endereço (por exemplo `http://localhost:8770/comunidade/?mock`). Fica tudo guardado só nesse browser, com dados de exemplo. Para desligar, usa `?mock=0`.
