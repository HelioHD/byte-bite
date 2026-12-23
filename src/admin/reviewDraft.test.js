import reviewsJson from "../data/reviews.json";
import {
  applyDraft,
  draftFromReview,
  draftFromWishlist,
  emptyDraft,
  slugify,
  uniqueId,
  validateDraft,
} from "./reviewDraft";

const wishlistPlace = {
  id: "ssam",
  name: "SSAM",
  category: "Coreana",
  neighborhood: "Asa Norte",
  status: "wishlist",
  description: "Comida coreana.",
  imageUrl: "/images/restaurants/ssam.jpg",
  mapLogoUrl: "/images/restaurants/ssam.jpg",
  coordinates: { lat: -15.79, lng: -47.88 },
  googleMapsUrl: "https://maps.example/ssam",
  wazeUrl: "https://waze.example/ssam",
};
const visitedPlace = { ...wishlistPlace, id: "acervo-cafe", name: "Acervo Café", status: "visited", rating: 3.5 };

function filledDraft(overrides = {}) {
  return {
    ...emptyDraft(),
    name: "Pão & Café Açaí",
    category: "Padaria",
    neighborhood: "Sudoeste",
    rating: 4.5,
    description: " Padaria de bairro. ",
    review: " Pão bom. ",
    coordinates: { lat: -15.8, lng: -47.92 },
    photo: { base64: "AAAA", dataUrl: "data:image/jpeg;base64,AAAA" },
    ...overrides,
  };
}

test("slugify strips accents and symbols", () => {
  expect(slugify("Pão & Café Açaí!")).toBe("pao-e-cafe-acai");
  expect(slugify("  ACERVO CAFÉ - Asa Norte ")).toBe("acervo-cafe-asa-norte");
});

test("uniqueId adds a suffix when the slug is taken", () => {
  expect(uniqueId("SSAM", new Set(["ssam", "ssam-2"]))).toBe("ssam-3");
  expect(uniqueId("!!!", new Set())).toBe("lugar");
});

test("validateDraft lists every missing field", () => {
  const errors = validateDraft(emptyDraft(), { requirePhoto: true });
  expect(Object.keys(errors).sort()).toEqual(
    ["category", "coordinates", "name", "neighborhood", "photo", "review"].sort()
  );
  expect(validateDraft(filledDraft(), { requirePhoto: true })).toEqual({});
  expect(validateDraft(filledDraft({ rating: 7 }), { requirePhoto: true })).toHaveProperty("rating");
});

test("a new review gets an id, links, the photo path and goes to the end", () => {
  const { reviews, entry } = applyDraft([visitedPlace, wishlistPlace], filledDraft(), {
    photoPathFor: (id) => `/images/restaurants/${id}-x.jpg`,
  });
  expect(reviews.map((item) => item.id)).toEqual(["acervo-cafe", "ssam", "pao-e-cafe-acai"]);
  expect(entry).toMatchObject({
    status: "visited",
    rating: 4.5,
    description: "Padaria de bairro.",
    review: "Pão bom.",
    imageUrl: "/images/restaurants/pao-e-cafe-acai-x.jpg",
    mapLogoUrl: "/images/restaurants/pao-e-cafe-acai-x.jpg",
    wazeUrl: "https://www.waze.com/ul?ll=-15.8,-47.92&navigate=yes",
  });
  expect(entry.googleMapsUrl).toBe(
    "https://www.google.com/maps/search/?api=1&query=P%C3%A3o%20%26%20Caf%C3%A9%20A%C3%A7a%C3%AD%2C%20Sudoeste%2C%20Bras%C3%ADlia%2C%20DF"
  );
});

test("reviewing a wishlist place keeps its id and links, without a new photo keeps its image", () => {
  const draft = { ...draftFromWishlist(wishlistPlace), rating: 5, review: "Top.", photo: null };
  const { reviews, entry } = applyDraft([wishlistPlace, visitedPlace], draft);
  expect(reviews.map((item) => item.id)).toEqual(["acervo-cafe", "ssam"]);
  expect(entry).toMatchObject({
    id: "ssam",
    status: "visited",
    rating: 5,
    imageUrl: "/images/restaurants/ssam.jpg",
    googleMapsUrl: "https://maps.example/ssam",
    wazeUrl: "https://waze.example/ssam",
  });
});

test("reviewing a wishlist place that is gone fails instead of creating a duplicate", () => {
  const draft = { ...draftFromWishlist(wishlistPlace), rating: 5, review: "Top." };
  expect(() => applyDraft([visitedPlace], draft)).toThrow("Quero ir");
});

const editedPlace = { ...visitedPlace, review: "Bom.", extra: "kept" };

test("editing keeps the slot, id, photo, links and unknown fields", () => {
  const draft = { ...draftFromReview(editedPlace), name: "Acervo", rating: 4, review: "Melhorou." };
  const { reviews, entry } = applyDraft([editedPlace, wishlistPlace], draft);
  expect(reviews.map((item) => item.id)).toEqual(["acervo-cafe", "ssam"]);
  expect(entry).toEqual({ ...editedPlace, name: "Acervo", rating: 4, review: "Melhorou." });
});

test("closing adds the flag and reopening removes it", () => {
  const closed = applyDraft([editedPlace], { ...draftFromReview(editedPlace), closed: true });
  expect(closed.entry).toEqual({ ...editedPlace, closed: true });
  const reopened = applyDraft(closed.reviews, { ...draftFromReview(closed.entry), closed: false });
  expect(reopened.entry).toEqual(editedPlace);
});

test("moving the pin rebuilds both links", () => {
  const { entry } = applyDraft([editedPlace], {
    ...draftFromReview(editedPlace),
    coordinates: { lat: -15.5, lng: -47.5 },
  });
  expect(entry.wazeUrl).toContain("ll=-15.5,-47.5");
  expect(entry.googleMapsUrl).toContain("api=1");
});

test("renaming refreshes a Google Maps link that was built from the old name", () => {
  const created = applyDraft([], filledDraft()).entry;
  const { entry } = applyDraft([created], { ...draftFromReview(created), name: "Nome Novo" });
  expect(entry.googleMapsUrl).toContain("Nome%20Novo");
  expect(entry.wazeUrl).toBe(created.wazeUrl);
});

test("editing a review that is gone fails", () => {
  expect(() => applyDraft([wishlistPlace], draftFromReview(editedPlace))).toThrow("não existe mais");
});

test("every published review can be edited, and saving it untouched changes nothing", () => {
  const visited = reviewsJson.filter((item) => item.status === "visited");
  expect(visited.length).toBeGreaterThan(0);
  visited.forEach((item) => {
    const draft = draftFromReview(item);
    expect(validateDraft(draft, { requirePhoto: false, currentRating: item.rating })).toEqual({});
    expect(applyDraft(reviewsJson, draft).reviews).toEqual(reviewsJson);
  });
});
