import { Header } from "./Header";

const APK_URL = "https://github.com/HelioHD/byte-bite/releases/latest/download/bytebite.apk";

const ANDROID_STEPS = [
  "Toque em “Baixar APK” no celular Android.",
  "Abra o arquivo bytebite.apk quando o download terminar.",
  "Se o Android avisar sobre apps de fontes desconhecidas, permita a instalação para o navegador que você usou.",
  "Toque em “Instalar” e pronto: o Byte & Bite aparece junto com seus outros apps.",
];

const IPHONE_STEPS = [
  "Abra este site no Safari do iPhone.",
  "Toque no botão Compartilhar (o quadrado com a seta para cima).",
  "Role as opções e toque em “Adicionar à Tela de Início”.",
  "Toque em “Adicionar”: o ícone do Byte & Bite aparece na tela e abre em tela cheia, como um app.",
];

const isAppleMobile =
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

function AndroidSection() {
  return (
    <section className="app-download__platform">
      <h3 className="app-download__subtitle">Android</h3>
      <a className="app-download__button" href={APK_URL} download>
        Baixar APK
      </a>
      <p className="app-download__meta">Android 6 ou mais novo · cerca de 20 MB</p>
      <ol className="app-download__steps">
        {ANDROID_STEPS.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <p className="app-download__note">
        O app não está na Play Store, por isso o Android pede essa permissão. Ele é aberto: o código está no{" "}
        <a href="https://github.com/HelioHD/byte-bite" target="_blank" rel="noopener noreferrer">
          GitHub
        </a>
        .
      </p>
    </section>
  );
}

function IphoneSection() {
  return (
    <section className="app-download__platform">
      <h3 className="app-download__subtitle">iPhone</h3>
      <p className="app-download__meta">Sem App Store e sem download: o próprio site vira app.</p>
      <ol className="app-download__steps">
        {IPHONE_STEPS.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
    </section>
  );
}

export function AppDownload() {
  const sections = isAppleMobile
    ? [<IphoneSection key="iphone" />, <AndroidSection key="android" />]
    : [<AndroidSection key="android" />, <IphoneSection key="iphone" />];

  return (
    <main className="app">
      <Header />

      <nav className="view-tabs" aria-label="Navegação do site">
        <a className="view-tab" href="/">
          Avaliados
        </a>
        <a className="view-tab" href="/#quero-ir">
          Quero ir
        </a>
        <a className="view-tab view-tab--active" href="/app" aria-current="page">
          Baixar app
        </a>
      </nav>

      <section className="app__panel app-download">
        <h2 className="section-title">Byte & Bite no seu celular</h2>
        <p className="app-download__lead">
          Todas as reviews e o mapa num ícone na tela do celular, abrindo direto no Maps ou no Waze. É gratuito e as
          reviews se atualizam sozinhas sempre que eu posto um restaurante novo.
        </p>
        {sections}
      </section>
    </main>
  );
}
