import { ClosedTag } from "./ClosedTag";
import { PlacePhoto } from "./PlacePhoto";
import { RatingMeter, Score } from "./Rating";

export function ReviewPanel({ restaurant, onEditReview }) {
  return (
    <article className={`review-panel bite ${restaurant.closed ? "is-closed" : ""}`} aria-labelledby="review-panel-name">
      <PlacePhoto src={restaurant.imageUrl} alt={`Foto do ${restaurant.name}`} className="review-panel__photo" />
      <div className="review-panel__body">
        <div className="review-panel__head">
          <Score rating={restaurant.rating} large />
          <div>
            <h2 id="review-panel-name" className="title">
              {restaurant.name}
            </h2>
            <p className="place-meta">
              {restaurant.category}, {restaurant.neighborhood}
            </p>
          </div>
        </div>
        <RatingMeter rating={restaurant.rating} />
        {restaurant.closed ? <ClosedTag /> : null}
        {restaurant.description ? <p className="review-panel__lead">{restaurant.description}</p> : null}
        <p className="review-panel__text">{restaurant.review}</p>
        <div className="actions">
          <a href={restaurant.googleMapsUrl} target="_blank" rel="noreferrer" className="btn">
            Google Maps
          </a>
          <a href={restaurant.wazeUrl} target="_blank" rel="noreferrer" className="btn btn--line">
            Waze
          </a>
          {onEditReview ? (
            <button type="button" className="btn btn--line" onClick={() => onEditReview(restaurant.id)}>
              Editar review
            </button>
          ) : null}
        </div>
      </div>
    </article>
  );
}
