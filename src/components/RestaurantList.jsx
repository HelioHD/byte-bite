import { useEffect, useMemo, useState } from "react";
import { ClosedTag } from "./ClosedTag";
import { PlacePhoto } from "./PlacePhoto";
import { Score } from "./Rating";

const PAGE_SIZE = 6;

export function RestaurantList({ restaurants, selectedRestaurant, onSelectRestaurant }) {
  const [page, setPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(restaurants.length / PAGE_SIZE));

  // Follows the selected place, so a tap on the map or a new filter shows the page that holds it.
  useEffect(() => {
    const index = restaurants.findIndex((restaurant) => restaurant.id === selectedRestaurant?.id);
    setPage(Math.floor(Math.max(0, index) / PAGE_SIZE) + 1);
  }, [selectedRestaurant, restaurants]);

  const pageItems = useMemo(
    () => restaurants.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [restaurants, page]
  );

  if (restaurants.length === 0) {
    return <p className="empty">Nenhum local encontrado. Tente outra busca ou troque o filtro acima.</p>;
  }

  return (
    <div className="place-list">
      <ul className="place-list__items">
        {pageItems.map((restaurant) => (
          <li key={restaurant.id}>
            <button
              type="button"
              className={`place-row ${restaurant.closed ? "is-closed" : ""}`}
              aria-current={selectedRestaurant?.id === restaurant.id ? "true" : undefined}
              onClick={() => onSelectRestaurant(restaurant.id)}
            >
              <PlacePhoto src={restaurant.imageUrl} className="place-row__photo" />
              <span className="place-row__text">
                <span className="place-name">{restaurant.name}</span>
                <span className="place-meta">
                  {restaurant.category}, {restaurant.neighborhood}
                </span>
                {restaurant.closed ? <ClosedTag /> : null}
              </span>
              <Score rating={restaurant.rating} />
            </button>
          </li>
        ))}
      </ul>

      {pageCount > 1 ? (
        <nav className="pagination" aria-label="Paginação da lista">
          <button
            type="button"
            className="pagination__btn"
            onClick={() => setPage(page - 1)}
            disabled={page === 1}
            aria-label="Página anterior"
          >
            ‹
          </button>
          <span className="pagination__status">
            {page} de {pageCount}
          </span>
          <button
            type="button"
            className="pagination__btn"
            onClick={() => setPage(page + 1)}
            disabled={page === pageCount}
            aria-label="Próxima página"
          >
            ›
          </button>
        </nav>
      ) : null}
    </div>
  );
}
