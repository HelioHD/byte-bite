const PLACEHOLDER_SRC = "/images/placeholder-restaurant.svg";

export function PlacePhoto({ src, alt = "", className }) {
  return (
    <img
      key={src}
      className={className}
      src={src || PLACEHOLDER_SRC}
      alt={alt}
      loading="lazy"
      onError={(event) => {
        event.currentTarget.onerror = null;
        event.currentTarget.src = PLACEHOLDER_SRC;
      }}
    />
  );
}
