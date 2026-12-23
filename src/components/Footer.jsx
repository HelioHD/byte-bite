const LOGO_SRC = `${process.env.PUBLIC_URL}/byte-bite-logo.png`;
const INSTAGRAM_URL = "https://www.instagram.com/reviews_do_helio/";
const SUGGEST_URL =
  "https://wa.me/5561999827436?text=Oi%20Hélio%2C%20quero%20te%20indicar%20um%20restaurante!";

export function Footer() {
  return (
    <>
      <div className="checker" />
      <footer className="footer">
        <div className="footer__inner">
          <img className="footer__logo" src={LOGO_SRC} alt="Byte & Bite" />
          <div className="actions">
            <a className="btn btn--on-blue" href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">
              Seguir no Instagram
            </a>
            <a className="btn btn--on-blue-line" href={SUGGEST_URL} target="_blank" rel="noopener noreferrer">
              Indicar restaurante
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
