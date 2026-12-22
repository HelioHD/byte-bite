import { Header } from "./Header";

const APK_URL = "https://github.com/HelioHD/byte-bite/releases/latest/download/bytebite.apk";

const INSTALL_STEPS = [
  "Toque em “Baixar APK” no celular Android.",
  "Abra o arquivo bytebite.apk quando o download terminar.",
  "Se o Android avisar sobre apps de fontes desconhecidas, permita a instalação para o navegador que você usou.",
  "Toque em “Instalar” e pronto: o Byte & Bite aparece junto com seus outros apps.",
];

export function AppDownload() {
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
        <h2 className="section-title">App Android do Byte & Bite</h2>
        <p className="app-download__lead">
          Todas as reviews e o mapa no seu celular, abrindo direto no Maps ou no Waze. O app é gratuito e atualiza as
          reviews sozinho sempre que eu posto um restaurante novo.
        </p>

        <a className="app-download__button" href={APK_URL} download>
          Baixar APK
        </a>
        <p className="app-download__meta">Android 6 ou mais novo · cerca de 20 MB</p>

        <h3 className="app-download__subtitle">Como instalar</h3>
        <ol className="app-download__steps">
          {INSTALL_STEPS.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>

        <p className="app-download__note">
          O app não está na Play Store, por isso o Android pede essa permissão. Ele é aberto: o código está no{" "}
          <a href="https://github.com/HelioHD/byte-bite" target="_blank" rel="noopener noreferrer">
            GitHub
          </a>
          . Por enquanto só tem versão para Android.
        </p>
      </section>
    </main>
  );
}
