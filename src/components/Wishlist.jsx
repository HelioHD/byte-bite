import { CategoryFilter } from "./CategoryFilter";
import { PlacePhoto } from "./PlacePhoto";

const WHATSAPP_NUMBER = "5561999827436";

function buildInviteUrl(restaurant) {
  const local = restaurant.neighborhood ? ` (${restaurant.neighborhood})` : "";
  const text = `Oi Hélio! 👀 Bora nesse ${restaurant.name}${local}? Tá na sua lista de "quero ir"!`;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

export function Wishlist({ restaurants, categories, selectedCategory, onSelectCategory }) {
  return (
    <section className="wishlist" aria-label="Quero ir">
      <CategoryFilter categories={categories} selected={selectedCategory} onSelect={onSelectCategory} />
      <p className="wishlist__hint">
        Lugares que ainda não visitei. Curtiu algum? Me chama no WhatsApp e bora juntos!
      </p>

      {restaurants.length === 0 ? (
        <p className="empty">Nenhum lugar encontrado. Tente outra busca ou troque o filtro acima.</p>
      ) : (
        <ul className="wish-grid">
          {restaurants.map((restaurant) => (
            <li key={restaurant.id} className="wish-card bite">
              <PlacePhoto src={restaurant.imageUrl} alt={`Foto do ${restaurant.name}`} className="wish-card__photo" />
              <div className="wish-card__body">
                <div>
                  <h2 className="place-name">{restaurant.name}</h2>
                  <p className="place-meta">{[restaurant.category, restaurant.neighborhood].filter(Boolean).join(", ")}</p>
                </div>
                <div className="wish-card__actions">
                  <a className="btn" href={buildInviteUrl(restaurant)} target="_blank" rel="noopener noreferrer">
                    Bora? Me chama
                  </a>
                  <a className="btn btn--line btn--small" href={restaurant.googleMapsUrl} target="_blank" rel="noreferrer">
                    Maps
                  </a>
                  <a className="btn btn--line btn--small" href={restaurant.wazeUrl} target="_blank" rel="noreferrer">
                    Waze
                  </a>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
