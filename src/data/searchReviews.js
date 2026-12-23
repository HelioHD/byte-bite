const SEARCH_FIELDS = ["name", "category", "neighborhood", "description"];

function normalizeText(text) {
  return (text || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function searchReviews(reviews, query) {
  const terms = normalizeText(query).split(/\s+/).filter(Boolean);
  if (terms.length === 0) return reviews;
  return reviews.filter((review) => {
    const haystack = normalizeText(SEARCH_FIELDS.map((field) => review[field]).join(" "));
    return terms.every((term) => haystack.includes(term));
  });
}
