export const RATING_OPTIONS = [5, 4.5, 4, 3.5, 3, 2.5, 2, 1.5, 1];

export function slugify(name) {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " e ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
}

export function uniqueId(name, existingIds) {
  const base = slugify(name) || "lugar";
  if (!existingIds.has(base)) return base;
  let suffix = 2;
  while (existingIds.has(`${base}-${suffix}`)) suffix += 1;
  return `${base}-${suffix}`;
}

export function buildGoogleMapsUrl(name, neighborhood) {
  const query = [name, neighborhood, "Brasília, DF"].filter(Boolean).join(", ");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function buildWazeUrl({ lat, lng }) {
  return `https://www.waze.com/ul?ll=${lat},${lng}&navigate=yes`;
}

export function validateDraft(draft, { requirePhoto }) {
  const errors = {};
  if (!draft.name.trim()) errors.name = "Dá um nome pro lugar.";
  if (!draft.category.trim()) errors.category = "Escolhe um tipo.";
  if (!draft.neighborhood.trim()) errors.neighborhood = "Qual o bairro?";
  if (!RATING_OPTIONS.includes(Number(draft.rating))) errors.rating = "Nota de 1 a 5.";
  if (!draft.review.trim()) errors.review = "Escreve o review.";
  if (!draft.coordinates) errors.coordinates = "Pega a localização.";
  if (requirePhoto && !draft.photo) errors.photo = "Tira ou escolhe uma foto.";
  return errors;
}

// Returns the new reviews list plus the entry that was written.
// A reviewed wishlist place leaves its old slot and joins the end, like any new review.
export function applyDraft(reviews, draft, { photoPathFor = () => null } = {}) {
  const base = draft.sourceId ? reviews.find((item) => item.id === draft.sourceId) : null;
  if (draft.sourceId && !base) {
    throw new Error("Esse lugar não está mais na lista Quero ir.");
  }

  const name = draft.name.trim();
  const neighborhood = draft.neighborhood.trim();
  const id = base ? base.id : uniqueId(name, new Set(reviews.map((item) => item.id)));
  const photoPath = photoPathFor(id);
  const imageUrl = photoPath || base?.imageUrl || "/images/placeholder-restaurant.svg";
  const coordinates = {
    lat: Number(draft.coordinates.lat),
    lng: Number(draft.coordinates.lng),
  };

  const entry = {
    id,
    name,
    category: draft.category.trim(),
    neighborhood,
    status: "visited",
    rating: Number(draft.rating),
    description: draft.description.trim(),
    review: draft.review.trim(),
    imageUrl,
    mapLogoUrl: photoPath || base?.mapLogoUrl || imageUrl,
    coordinates,
    googleMapsUrl: base?.googleMapsUrl || buildGoogleMapsUrl(name, neighborhood),
    wazeUrl: base?.wazeUrl || buildWazeUrl(coordinates),
  };

  const rest = reviews.filter((item) => item.id !== id);
  return { reviews: [...rest, entry], entry };
}

export function emptyDraft() {
  return {
    sourceId: null,
    name: "",
    category: "",
    neighborhood: "",
    rating: 4,
    description: "",
    review: "",
    coordinates: null,
    photo: null,
  };
}

export function draftFromWishlist(place) {
  return {
    ...emptyDraft(),
    sourceId: place.id,
    name: place.name,
    category: place.category,
    neighborhood: place.neighborhood,
    description: place.description || "",
    coordinates: place.coordinates ? { ...place.coordinates } : null,
  };
}
