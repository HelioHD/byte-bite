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

// Older reviews carry ratings outside the half-point scale (4.8, 0); editing one must not force a new rating.
export function ratingOptionsFor(currentRating) {
  if (currentRating == null || RATING_OPTIONS.includes(currentRating)) return RATING_OPTIONS;
  return [...RATING_OPTIONS, currentRating].sort((a, b) => b - a);
}

export function validateDraft(draft, { requirePhoto, currentRating }) {
  const errors = {};
  if (!draft.name.trim()) errors.name = "Dá um nome pro lugar.";
  if (!draft.category.trim()) errors.category = "Escolhe um tipo.";
  if (!draft.neighborhood.trim()) errors.neighborhood = "Qual o bairro?";
  if (!ratingOptionsFor(currentRating).includes(Number(draft.rating))) errors.rating = "Nota de 1 a 5.";
  if (!draft.review.trim()) errors.review = "Escreve o review.";
  if (!draft.coordinates) errors.coordinates = "Pega a localização.";
  if (requirePhoto && !draft.photo) errors.photo = "Tira ou escolhe uma foto.";
  return errors;
}

// Hand-picked links survive an edit; links built from data that just changed do not.
function buildLinks(base, isEdit, { name, neighborhood, coordinates }) {
  const moved =
    isEdit && (base.coordinates.lat !== coordinates.lat || base.coordinates.lng !== coordinates.lng);
  const generatedMaps =
    isEdit && base.googleMapsUrl === buildGoogleMapsUrl(base.name, base.neighborhood);
  return {
    googleMapsUrl:
      (!moved && !generatedMaps && base?.googleMapsUrl) || buildGoogleMapsUrl(name, neighborhood),
    wazeUrl: (!moved && base?.wazeUrl) || buildWazeUrl(coordinates),
  };
}

// Returns the new reviews list plus the entry that was written.
// An edited review keeps its slot. A reviewed wishlist place leaves its old slot and joins the end, like any new review.
export function applyDraft(reviews, draft, { photoPathFor = () => null } = {}) {
  const isEdit = Boolean(draft.isEdit);
  const expectedStatus = isEdit ? "visited" : "wishlist";
  const base = draft.sourceId
    ? reviews.find((item) => item.id === draft.sourceId && item.status === expectedStatus)
    : null;
  if ((draft.sourceId || isEdit) && !base) {
    throw new Error(
      isEdit ? "Esse review não existe mais na lista." : "Esse lugar não está mais na lista Quero ir."
    );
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
    ...(isEdit ? base : {}),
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
    ...buildLinks(base, isEdit, { name, neighborhood, coordinates }),
  };
  if (draft.closed) entry.closed = true;
  else delete entry.closed;

  if (isEdit) {
    return { reviews: reviews.map((item) => (item.id === id ? entry : item)), entry };
  }

  const rest = reviews.filter((item) => item.id !== id);
  return { reviews: [...rest, entry], entry };
}

export function emptyDraft() {
  return {
    sourceId: null,
    isEdit: false,
    closed: false,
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

export function draftFromReview(review) {
  return {
    ...draftFromWishlist(review),
    isEdit: true,
    closed: Boolean(review.closed),
    rating: review.rating,
    review: review.review,
  };
}
