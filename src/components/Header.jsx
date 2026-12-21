import { useState } from "react";

const AVATAR_SRC = `${process.env.PUBLIC_URL}/helio-avatar.png`;
const CHARACTER_SRC = `${process.env.PUBLIC_URL}/characters.png`;
const LOGO_SRC = `${process.env.PUBLIC_URL}/byte-bite-logo.png`;

export function Header({ onPostReview, onLogoTap }) {
  const [characterArtLoaded, setCharacterArtLoaded] = useState(true);
  const [logoOk, setLogoOk] = useState(true);

  return (
    <header className="header">
      <div className="header__row">
        <div className="header__title-wrap">
          <div className="header__logo-wrap" onClick={onLogoTap}>
            {logoOk ? (
              <img
                src={LOGO_SRC}
                alt="Byte & Bite"
                className="header__logo-img"
                onError={() => setLogoOk(false)}
              />
            ) : (
              <span className="header__logo-fallback" role="img" aria-label="Byte & Bite">
                Byte & Bite
              </span>
            )}
          </div>
          <div className="header__heading-row">
            <div className="header__avatar-wrap">
              <img
                src={AVATAR_SRC}
                alt="Hélio — retrato em cartoon"
                className="header__avatar"
                width={88}
                height={88}
              />
            </div>
            <h1>Meus restaurantes avaliados</h1>
          </div>
          <p className="header__subtitle">
            Veja minhas notas e avaliações de cada restaurante, bar e café que seu amigo Hélio já visitou aqui em Brasília (por enquanto hahaha). Acompanhe também no Instagram{" "}
            <a className="header__subtitle-link" href="https://www.instagram.com/reviews_do_helio/" target="_blank" rel="noopener noreferrer">
              @reviews_do_helio
            </a>
            .
          </p>
        </div>

        <div className="header__aside">
          {characterArtLoaded && (
            <aside className="header__art" aria-label="Arte dos personagens do projeto">
              <img
                src={CHARACTER_SRC}
                alt="Personagens Byte & Bite"
                className="header__art-img"
                onError={() => setCharacterArtLoaded(false)}
              />
            </aside>
          )}
          <div className="header__side-note" role="note">
            Mapa interativo + lista com filtros: encontre o lugar, abra no Maps ou no Waze e leia a avaliação completa.
          </div>
        </div>
      </div>

      <div className="header__cta-row">
        {onPostReview ? (
          <button type="button" className="instagram-button post-review-button" onClick={onPostReview}>
            + Postar review
          </button>
        ) : null}
        <a
          className="instagram-button"
          href="https://www.instagram.com/reviews_do_helio/"
          target="_blank"
          rel="noopener noreferrer"
        >
          Seguir @reviews_do_helio no Instagram
        </a>
        <a
          className="whatsapp-button"
          href="https://wa.me/5561999827436?text=Oi%20Hélio%2C%20quero%20te%20indicar%20um%20restaurante!"
          target="_blank"
          rel="noopener noreferrer"
        >
          Indicar restaurante no WhatsApp
        </a>
      </div>
    </header>
  );
}
