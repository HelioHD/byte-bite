import { applyDraft, draftFromWishlist, emptyDraft, slugify, uniqueId, validateDraft } from "./reviewDraft";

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
