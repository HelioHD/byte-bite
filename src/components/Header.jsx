const AVATAR_SRC = `${process.env.PUBLIC_URL}/helio-avatar.png`;
const LOGO_SRC = `${process.env.PUBLIC_URL}/byte-bite-logo.png`;

export function Header({ title, subtitle, searching = false, showDownload = false, onPostReview, onLogoTap, children }) {
  return (
    <>
      <header className={`header ${searching ? "header--searching" : ""}`}>
        <div className="header__inner">
          <div className="header__text">
            <div className="header__bar">
              <img src={LOGO_SRC} alt="Byte & Bite" className="header__logo" onClick={onLogoTap} />
              {showDownload ? (
                <a className="btn btn--on-blue-line btn--small" href="/app">
                  Baixar app
                </a>
              ) : null}
            </div>
            <h1>{title}</h1>
            <p className="header__subtitle">{subtitle}</p>
            {children}
            {onPostReview ? (
              <button type="button" className="btn btn--on-blue header__post" onClick={onPostReview}>
                Postar review
              </button>
            ) : null}
          </div>
          <div className="header__portrait">
            <img src={AVATAR_SRC} alt="Retrato do Hélio" />
          </div>
        </div>
      </header>
      <div className="checker" />
    </>
  );
}
