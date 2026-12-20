# Byte & Bite

[English](README.md) · **Português**

Reviews de restaurantes, bares e cafés de Brasília, do [@reviews_do_helio](https://instagram.com/reviews_do_helio).
Um código só, dois destinos: o site e um app Android.

- **Mapa** com pinos agrupados (Leaflet + mapa vetorial MapLibre do OpenFreeMap).
- **Lista** com filtro por categoria, e a lista "quero ir".
- **Cada review** abre no Google Maps ou no Waze.

Todos os dados ficam em [`src/data/reviews.json`](src/data/reviews.json); as fotos, em `public/images`.

## Rodando o site

```bash
npm install
npm start          # servidor de desenvolvimento
npm run build      # build de produção em build/
```

## App Android

O app é o mesmo build do React empacotado pelo [Capacitor 7](https://capacitorjs.com/). Os reviews e as fotos
vão dentro do APK, então a lista e os reviews funcionam offline; só o mapa precisa de internet.

```bash
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug    # precisa de JDK 21 (o jbr do Android Studio serve)
# APK: android/app/build/outputs/apk/debug/app-debug.apk
```

O ícone e a tela de abertura vêm de `assets/` (o "&" em pixel do logo sobre o azul da marca), gerados com
`npx capacitor-assets generate --android`.

### Por que essas escolhas

| Decisão | Escolha | Descartado | Motivo |
|---|---|---|---|
| Casca do app | **Capacitor** | React Native, só PWA | reaproveita o site como está; APK de verdade, que instala e roda offline |
| Versão do Capacitor | **7** | 9 | o 9 exige Node 24; o 7 compila com o que já está instalado |
| Tela cheia (edge-to-edge) | **`adjustMarginsForEdgeToEdge: force`** + fundo azul na janela | safe-area no CSS | o Android 15+ desenha o app atrás da barra de status; o WebView não informa as margens com confiança |
| Mapa no celular | **dois dedos pra mover**, um dedo rola a página | mapa sempre arrastável | o mapa ocupa a largura toda e prendia a rolagem da página no celular |
