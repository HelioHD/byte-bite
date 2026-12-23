import { Capacitor } from "@capacitor/core";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "./App.css";
import { AdminPanel } from "./admin/AdminPanel";
import { hasToken } from "./admin/tokenStore";
import { CategoryFilter } from "./components/CategoryFilter";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { RestaurantMap } from "./components/RestaurantMap";
import { RestaurantList } from "./components/RestaurantList";
import { ReviewPanel } from "./components/ReviewPanel";
import { SearchBox } from "./components/SearchBox";
import { Wishlist } from "./components/Wishlist";
import { searchReviews } from "./data/searchReviews";
import { useReviews } from "./data/useReviews";
import { startLiveUpdate } from "./updater/startLiveUpdate";

const STACKED_LAYOUT = "(max-width: 960px)";
const isNative = Capacitor.isNativePlatform();
const isInstalledWebApp =
  window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
const SECRET_TAPS = 7;
const SECRET_WINDOW_MS = 3000;

function App() {
  useEffect(() => {
    if (isNative) startLiveUpdate().catch(() => {});
  }, []);
  const { reviews, replaceReviews } = useReviews();
  const reviewRef = useRef(null);
  const [view, setView] = useState(() => (window.location.hash === "#quero-ir" ? "wishlist" : "visited"));
  const [selectedCategory, setSelectedCategory] = useState("Todos");
  const [wishlistCategory, setWishlistCategory] = useState("Todos");
  const [selectedRestaurantId, setSelectedRestaurantId] = useState(null);
  const [query, setQuery] = useState("");
  const [adminOpen, setAdminOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [canPost, setCanPost] = useState(false);
  const logoTapsRef = useRef([]);

  // The post button only shows on a phone that already holds a token; the first setup hides behind
  // tapping the logo, so people who install the APK never meet the admin screen.
  useEffect(() => {
    if (isNative && !adminOpen) hasToken().then(setCanPost);
  }, [adminOpen]);

  const openAdmin = useCallback((reviewId = null) => {
    setEditingId(reviewId);
    setAdminOpen(true);
  }, []);

  const handleLogoTap = useCallback(() => {
    if (!isNative) return;
    const now = Date.now();
    const recent = [...logoTapsRef.current.filter((time) => now - time < SECRET_WINDOW_MS), now];
    logoTapsRef.current = recent;
    if (recent.length >= SECRET_TAPS) {
      logoTapsRef.current = [];
      openAdmin();
    }
  }, [openAdmin]);

  const visitedRestaurants = useMemo(() => reviews.filter((review) => review.status === "visited"), [reviews]);
  const wishlistRestaurants = useMemo(() => reviews.filter((review) => review.status === "wishlist"), [reviews]);

  const closeAdmin = useCallback(() => setAdminOpen(false), []);

  const handlePublished = useCallback(
    (result, photoDataUrl) => {
      replaceReviews(result.reviews, { entryId: result.entry.id, photoDataUrl });
      setView("visited");
      setSelectedCategory("Todos");
      setQuery("");
      setSelectedRestaurantId(result.entry.id);
    },
    [replaceReviews]
  );

  const openReview = useCallback((id) => {
    setSelectedRestaurantId(id);
    const block = window.matchMedia(STACKED_LAYOUT).matches ? "start" : "nearest";
    requestAnimationFrame(() => reviewRef.current?.scrollIntoView({ behavior: "smooth", block }));
  }, []);

  const categories = useMemo(
    () => ["Todos", ...new Set(visitedRestaurants.map((restaurant) => restaurant.category))],
    [visitedRestaurants]
  );

  const wishlistCategories = useMemo(
    () => ["Todos", ...new Set(wishlistRestaurants.map((restaurant) => restaurant.category))],
    [wishlistRestaurants]
  );

  const matchingVisited = useMemo(() => searchReviews(visitedRestaurants, query), [visitedRestaurants, query]);
  const matchingWishlist = useMemo(() => searchReviews(wishlistRestaurants, query), [wishlistRestaurants, query]);

  const filteredWishlist = useMemo(() => {
    if (wishlistCategory === "Todos") {
      return matchingWishlist;
    }
    return matchingWishlist.filter((restaurant) => restaurant.category === wishlistCategory);
  }, [wishlistCategory, matchingWishlist]);

  const filteredRestaurants = useMemo(() => {
    if (selectedCategory === "Todos") {
      return matchingVisited;
    }

    return matchingVisited.filter((restaurant) => restaurant.category === selectedCategory);
  }, [selectedCategory, matchingVisited]);

  const safeSelectedRestaurantId = useMemo(() => {
    const exists = filteredRestaurants.some((restaurant) => restaurant.id === selectedRestaurantId);
    return exists ? selectedRestaurantId : filteredRestaurants[0]?.id;
  }, [filteredRestaurants, selectedRestaurantId]);

  const selectedRestaurant = useMemo(
    () => filteredRestaurants.find((restaurant) => restaurant.id === safeSelectedRestaurantId),
    [filteredRestaurants, safeSelectedRestaurantId]
  );

  return (
    <>
      <Header
        title="Meus restaurantes avaliados"
        subtitle="Minhas notas de cada restaurante, bar e café que já visitei em Brasília."
        searching={query !== ""}
        showDownload={!isNative && !isInstalledWebApp}
        onPostReview={canPost ? () => openAdmin() : undefined}
        onLogoTap={handleLogoTap}
      >
        <SearchBox value={query} onChange={setQuery} />
      </Header>

      <main className="page">
        <div className="view-tabs" role="tablist" aria-label="Trocar visualização">
          <button
            type="button"
            role="tab"
            aria-selected={view === "visited"}
            className="view-tab"
            onClick={() => setView("visited")}
          >
            Avaliados <span className="view-tab__count">{matchingVisited.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === "wishlist"}
            className="view-tab"
            onClick={() => setView("wishlist")}
          >
            Quero ir <span className="view-tab__count">{matchingWishlist.length}</span>
          </button>
        </div>

        {view === "visited" ? (
          <>
            <CategoryFilter categories={categories} selected={selectedCategory} onSelect={setSelectedCategory} />
            <div className="explore">
              <RestaurantMap
                restaurants={filteredRestaurants}
                selectedRestaurantId={safeSelectedRestaurantId}
                onSelectRestaurant={setSelectedRestaurantId}
                onOpenReview={openReview}
              />
              <RestaurantList
                restaurants={filteredRestaurants}
                selectedRestaurant={selectedRestaurant}
                onSelectRestaurant={openReview}
              />
            </div>
            {selectedRestaurant ? (
              <div ref={reviewRef} className="review-anchor">
                <ReviewPanel restaurant={selectedRestaurant} onEditReview={canPost ? openAdmin : undefined} />
              </div>
            ) : null}
          </>
        ) : (
          <Wishlist
            restaurants={filteredWishlist}
            categories={wishlistCategories}
            selectedCategory={wishlistCategory}
            onSelectCategory={setWishlistCategory}
          />
        )}
      </main>

      <Footer />

      {adminOpen ? (
        <AdminPanel
          reviews={reviews}
          initialEditId={editingId}
          onClose={closeAdmin}
          onPublished={handlePublished}
        />
      ) : null}
    </>
  );
}

export default App;
