import { searchReviews } from "./searchReviews";

const reviews = [
  { id: "acervo", name: "ACERVO CAFÉ", category: "Caféteria", neighborhood: "Asa Norte", description: "Brutalista." },
  { id: "ambar", name: "Ambar", category: "Bar", neighborhood: "Asa Sul", description: "Música ao vivo" },
  { id: "ssam", name: "SSAM", category: "Coreana", neighborhood: "Asa Norte" },
];
const idsFor = (query) => searchReviews(reviews, query).map((item) => item.id);

test("ignores case and accents", () => {
  expect(idsFor("cafe")).toEqual(["acervo"]);
  expect(idsFor("MÚSICA")).toEqual(["ambar"]);
});

test("every word has to match, in any field", () => {
  expect(idsFor("asa norte")).toEqual(["acervo", "ssam"]);
  expect(idsFor("norte coreana")).toEqual(["ssam"]);
  expect(idsFor("sul coreana")).toEqual([]);
});

test("a blank search keeps the whole list", () => {
  expect(searchReviews(reviews, "   ")).toBe(reviews);
});
