# Byte & Bite

[English](README.md) · **Português**

Reviews de restaurantes, bares e cafés de Brasília, do [@reviews_do_helio](https://instagram.com/reviews_do_helio).
Um código só, dois destinos: o site e um app Android.

- **Mapa** com pinos agrupados (Leaflet + mapa vetorial MapLibre do OpenFreeMap).
- **Lista** com filtro por categoria, e a lista "quero ir".
- **Busca** por nome, tipo, bairro ou descrição, sem ligar pra acento; filtra as duas listas e o mapa.
- **Tag FECHADO** (`"closed": true` nos dados) pra lugar que fechou: o review continua, o pino fica cinza.
- **Cada review** abre no Google Maps ou no Waze.

Todos os dados ficam em [`src/data/reviews.json`](src/data/reviews.json); as fotos, em `public/images`.

## Rodando o site

```bash
npm install
npm start          # servidor de desenvolvimento
npm run build      # build de produção em build/
```

## Visual

O visual segue o design system do Byte & Bite: três cores (`#0420BF`, `#031CA6`, `#F2E7DC`) em campos chapados, sem
sombra. As cores, fontes e raios são variáveis em `src/index.css`; os componentes usam só elas, em `src/App.css`.

- **Bite** é o que dá fome: títulos em Bagel Fat One, fotos, formas redondas.
- **Byte** é o que é dado: notas e contagens em Jersey 15, faixa xadrez, a mordida em degraus de pixel nos cards. A
  Jersey 15 foi escolhida porque o 5 não se confunde com 8.
- As fontes (licença OFL, do Google Fonts) ficam em `src/fonts`, então o app mostra as letras certas mesmo offline.

## App Android

O app é o mesmo build do React empacotado pelo [Capacitor 7](https://capacitorjs.com/). Os reviews e as fotos
vão dentro do APK, então a lista e os reviews funcionam offline; só o mapa precisa de internet. Ao abrir, o app
também busca o `/reviews.json` do site (copiado pro build pelo `postbuild`), então review postado depois que o
APK foi gerado aparece sem reinstalar. As fotos desses reviews vêm do site.

```bash
npm run app:apk    # precisa de JDK 21 (o jbr do Android Studio serve)
# APK: android/app/build/outputs/apk/debug/app-debug.apk
```

O ícone e a tela de abertura vêm de `assets/` (o "&" em pixel do logo sobre o azul da marca), gerados com
`npx capacitor-assets generate --android`.

## Atualizando os apps instalados

Review novo ou editado chega sozinho no app. Mudança de tela e de código também: o app baixa em segundo plano um
pacote assinado e troca na próxima vez que abrir, ou ao voltar depois de 10 minutos fora, nunca com o admin
aberto. APK novo só pra mudança nativa (plugin, permissão, ícone).

```bash
npm run app:web    # gera, assina, escreve dist/web-<versão>.zip e public/app-update.json
```

O script mostra os dois passos pra publicar: subir o zip numa Release do GitHub e dar push no `app-update.json`.
Só dar push no código do site não muda o app.

- O app só abre pacote assinado com a chave privada em `~/.byte-bite/update-key.pem`, que fica fora do repositório.
  Quem invadir o site ou o repo não consegue mandar código pros celulares. **Faz backup da chave**: sem ela, só dá
  pra atualizar com APK novo.
- Se a versão nova não abrir em 30 segundos, o app volta pra anterior e não tenta aquela de novo.
- Quando o código web passar a precisar de algo nativo, aumenta o `MIN_NATIVE_BUILD` em `scripts/buildApp.mjs`
  pra que os APKs antigos pulem essa atualização.
- O número da versão no `app-update.json` não é assinado: quem controlar o site conseguiria oferecer de novo um
  pacote antigo assinado, mas não um feito por ele.
- Usa o [`@capgo/capacitor-updater`](https://github.com/Cap-go/capacitor-updater) sem o serviço da Capgo; as
  estatísticas estão desligadas.

## Postando review pelo app

Só o app Android posta, e só num celular que já tem token: ali o cabeçalho mostra **+ Postar review**. Quem mais
instalar o APK nunca vê esse botão. A primeira configuração abre **tocando 7 vezes no logo** em até 3 segundos.
Não tem servidor: o app commita direto neste repositório pela API do GitHub, e a Vercel rebuilda o site com o push.

1. Cria um **token fine-grained** em github.com → Settings → Developer settings → Personal access tokens.
   Repository access: **só o `byte-bite`**. Permissions: **Contents → Read and write**, mais nada.
2. Toca 7 vezes no logo e cola o token, uma vez só. Ele fica guardado com o
   [`@capgo/capacitor-native-biometric`](https://github.com/Cap-go/capacitor-native-biometric), cifrado por uma
   chave do Android Keystore, e o app pede a digital (ou o bloqueio de tela) antes de salvar ou usar.
3. Preenche o formulário: lugar novo ou um da lista "Quero ir". O app tira a foto (câmera ou galeria) e pega o GPS.
4. **Publicar** faz um commit só, com a foto em `public/images/restaurants/` e o `src/data/reviews.json`
   atualizado. Se a branch andou no meio do caminho, ele tenta de novo uma vez em cima da versão nova.

Pra mudar um review já publicado, usa **Editar review** no próprio review ou na tela de admin. Dá pra mudar todos
os campos, a foto é opcional, e a caixinha no topo liga ou desliga a tag FECHADO.

O que o app faz com os dados:

- A foto é recodificada em JPEG, 1280 px no lado maior, o que também **apaga o EXIF** (incluindo o GPS da câmera).
- Cada foto ganha um nome novo (`<id>-<hora>.jpg`), então uma cópia velha dentro do APK ou em cache nunca esconde a nova.
- Review novo entra no fim da lista; um lugar da "Quero ir" avaliado mantém id e links e também vai pro fim. Os
  links de Google Maps e Waze saem do nome e do GPS.
- Review editado mantém o id e a posição na lista. Os links de mapa só são refeitos quando a localização muda, ou
  quando o link tinha sido montado com um nome ou bairro que mudou.
- O formulário fica salvo no celular enquanto você digita, então fechar o app ou falhar a publicação não perde o rascunho.
- O log da ponte do Capacitor está desligado (`loggingBehavior: "none"`). Em build debug ele imprime no logcat
  cada chamada de plugin com os argumentos, e isso incluiria o token.

Limites, sem enfeite:

- Quem confere a digital é o app; a chave do Keystore em si não exige digital. Alguém com o celular
  desbloqueado e com root conseguiria ler o token. O token só escreve neste repositório.
- Na hora de salvar o token, o app não consegue saber se ele tem permissão de escrita: um token sem ela só é
  recusado na primeira publicação, com uma mensagem dizendo qual permissão falta.
- Logo depois de publicar, o site leva uns 2 minutos pra rebuildar. Reabrir o app nessa janela mostra a lista
  antiga até o deploy terminar.

Testes: `CI=true npm test` cobre as regras do rascunho e a sequência do commit contra uma API do GitHub falsa.

### Por que essas escolhas

| Decisão | Escolha | Descartado | Motivo |
|---|---|---|---|
| Casca do app | **Capacitor** | React Native, só PWA | reaproveita o site como está; APK de verdade, que instala e roda offline |
| Versão do Capacitor | **7** | 9 | o 9 exige Node 24; o 7 compila com o que já está instalado |
| Tela cheia (edge-to-edge) | **`adjustMarginsForEdgeToEdge: force`** + fundo azul na janela | safe-area no CSS | o Android 15+ desenha o app atrás da barra de status; o WebView não informa as margens com confiança |
| Postar review | **app commita no repo pela API do GitHub** | API + banco próprios (`byte-bite-api`) | sem servidor pra hospedar nem pagar; o git guarda o histórico de cada review |
| Token | **token fine-grained, um repo, só Contents** | GitHub App com device flow | configura uma vez; o token não mexe em mais nada |
| Commit | **Git Data API, um commit com foto + JSON** | Contents API, um commit por arquivo | o site nunca publica um review sem a foto |
| Mapa no celular | **dois dedos pra mover**, um dedo rola a página | mapa sempre arrastável | o mapa ocupa a largura toda e prendia a rolagem da página no celular |
