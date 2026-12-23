import { Capacitor } from "@capacitor/core";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import "./App.css";
import { AdminPanel } from "./admin/AdminPanel";
import { hasToken } from "./admin/tokenStore";
import { Header } from "./components/Header";
import { RestaurantMap } from "./components/RestaurantMap";
import { RestaurantList } from "./components/RestaurantList";
import { SearchBox } from "./components/SearchBox";
import { Wishlist } from "./components/Wishlist";
import { searchReviews } from "./data/searchReviews";
import { useReviews } from "./data/useReviews";
import { applyThemeToDocument } from "./theme/theme";
import { startLiveUpdate } from "./updater/startLiveUpdate";

const LIST_SCROLL_BREAKPOINT = "(max-width: 960px)";
const isNative = Capacitor.isNativePlatform();
const isInstalledWebApp =
  window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
const SECRET_TAPS = 7;
const SECRET_WINDOW_MS = 3000;

function App() {
  useLayoutEffect(() => {
    applyThemeToDocument();
  }, []);
  useEffect(() => {
    if (isNative) startLiveUpdate().catch(() => {});
  }, []);
  const { reviews, replaceReviews } = useReviews();
  const listPanelRef = useRef(null);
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

  const handleSelectRestaurant = useCallback((id, options) => {
    setSelectedRestaurantId(id);
    if (!options?.scrollToList || typeof window === "undefined") {
      return;
    }
    const stackedLayout = window.matchMedia(LIST_SCROLL_BREAKPOINT).matches;
    if (!stackedLayout) {
      return;
    }
    requestAnimationFrame(() => {
      listPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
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
    <main className="app">
      <Header onPostReview={canPost ? () => openAdmin() : undefined} onLogoTap={handleLogoTap} />

      <div className="view-tabs" role="tablist" aria-label="Trocar visualização">
        <button
          type="button"
          role="tab"
          aria-selected={view === "visited"}
          className={`view-tab ${view === "visited" ? "view-tab--active" : ""}`}
          onClick={() => setView("visited")}
        >
          Avaliados ({matchingVisited.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={view === "wishlist"}
          className={`view-tab ${view === "wishlist" ? "view-tab--active" : ""}`}
          onClick={() => setView("wishlist")}
        >
          Quero ir ({matchingWishlist.length})
        </button>
        {isNative || isInstalledWebApp ? null : (
          <a className="view-tab" href="/app">
            Baixar app
          </a>
        )}
      </div>

      <SearchBox value={query} onChange={setQuery} />

      {view === "visited" ? (
        <section className="app__content">
          <div className="app__panel app__panel--map">
            <h2 className="section-title">Mapa dos restaurantes avaliados</h2>
            <RestaurantMap
              restaurants={filteredRestaurants}
              selectedRestaurantId={safeSelectedRestaurantId}
              onSelectRestaurant={handleSelectRestaurant}
            />
          </div>

          <div ref={listPanelRef} className="app__panel app__panel--list">
            <RestaurantList
              categories={categories}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              restaurants={filteredRestaurants}
              selectedRestaurant={selectedRestaurant}
              onSelectRestaurant={handleSelectRestaurant}
              onEditReview={canPost ? openAdmin : undefined}
            />
          </div>
        </section>
      ) : (
        <section className="app__panel app__panel--wishlist">
          <Wishlist
            restaurants={filteredWishlist}
            categories={wishlistCategories}
            selectedCategory={wishlistCategory}
            onSelectCategory={setWishlistCategory}
          />
        </section>
      )}

      {adminOpen ? (
        <AdminPanel
          reviews={reviews}
          initialEditId={editingId}
          onClose={closeAdmin}
          onPublished={handlePublished}
        />
      ) : null}
    </main>
  );
}

export default App;
