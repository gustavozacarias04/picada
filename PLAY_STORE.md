# Publicar o Dia de Pesca na Google Play

A app Android é o próprio site dentro de uma *Trusted Web Activity* (TWA): abre em ecrã inteiro, sem barra do browser, e atualiza-se sozinha sempre que o site muda. Não há código Android para manter.

## O que já está feito no site

- Manifesto (`manifest.webmanifest`) com `id`, nome, cores, ícones normais e *maskable* (192 e 512 px), atalhos e categorias.
- Service worker com página offline (`offline.html`) e cópia dos pesqueiros já abertos.
- HTTPS (GitHub Pages).
- Geração automática de `.well-known/assetlinks.json` quando `SITE.android` estiver preenchido em `js/config.js`.

## O que é preciso decidir/fazer (só tu podes)

1. **Domínio próprio primeiro.** A Google exige o ficheiro `/.well-known/assetlinks.json` na **raiz** do domínio. Em `gustavozacarias04.github.io/pesca-setubal/` a raiz é `gustavozacarias04.github.io`, que não é este repositório. Com `diadepesca.pt` (ou outro) já funciona.
2. **Conta de programador Google Play**: pagamento único de 25 USD, verificação de identidade e, para contas pessoais novas, um teste fechado com 12 testadores durante 14 dias antes de publicar.

## Passos

1. Ligar o domínio (ver README → «Domínio próprio») e confirmar que o site abre em `https://<domínio>/`.
2. Abrir [pwabuilder.com](https://www.pwabuilder.com), colar o endereço do site e escolher **Package for stores → Android**.
   - *Package ID*: por ex. `pt.diadepesca.app`
   - *App name*: `Dia de Pesca`
   - Deixar o PWABuilder criar a chave de assinatura e **guardar o ficheiro da chave e as passwords num sítio seguro** (sem isto não há atualizações futuras).
3. O PWABuilder dá um ficheiro `assetlinks.json` com a impressão digital SHA-256. Copiar o *package* e o *sha256* para `SITE.android` em `js/config.js` e fazer push: o site passa a publicar `/.well-known/assetlinks.json`.
   - Se usares a *Play App Signing* (recomendado), acrescenta também a impressão digital que aparece na Play Console em **Integridade da app → Assinatura da app**.
4. Na [Play Console](https://play.google.com/console): criar a app, carregar o `.aab`, preencher a ficha (descrição, capturas de ecrã do telemóvel, ícone 512 px — `icons/icon-512.png`, gráfico de destaque 1024×500), política de privacidade e questionário de classificação.
5. Política de privacidade: o site não usa contas, publicidade nem cookies de rastreio; guarda só preferências no próprio telemóvel e, se o registo de capturas estiver ligado, os dados anónimos da captura. Uma página simples com isto chega.

## Texto curto para a ficha (sugestão)

> Onde e quando pescar em Portugal. Marés calibradas, períodos solunares, vento e ondulação de 13 fontes cruzadas, nota diária para 58 pesqueiros e 10 espécies, regras da pesca lúdica e alertas no calendário.
