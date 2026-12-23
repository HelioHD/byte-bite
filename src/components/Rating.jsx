const SQUARES = [0, 1, 2, 3, 4];

export function formatRating(rating) {
  return String(rating).replace(".", ",");
}

export function Score({ rating, large = false }) {
  return <span className={`score ${large ? "score--large" : ""}`}>{formatRating(rating)}</span>;
}

export function RatingMeter({ rating }) {
  return (
    <span className="rating-meter" role="img" aria-label={`Nota ${formatRating(rating)} de 5`}>
      {SQUARES.map((index) => {
        const fill = Math.min(1, Math.max(0, rating - index));
        return <i key={index} style={{ "--fill": `${Math.round(fill * 100)}%` }} />;
      })}
    </span>
  );
}
