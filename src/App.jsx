import { Capacitor } from "@capacitor/core";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import "./App.css";
import { AdminPanel } from "./admin/AdminPanel";
import { hasToken } from "./admin/tokenStore";
import { Header } from "./components/Header";
import { RestaurantMap } from "./components/RestaurantMap";
import { RestaurantList } from "./components/RestaurantList";
import { Wishlist } from "./components/Wishlist";
import { useReviews } from "./data/useReviews";
import { applyThemeToDocument } from "./theme/theme";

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
  const { reviews, replaceReviews } = useReviews();
  const listPanelRef = useRef(null);
  const [view, setView] = useState(() => (window.location.hash === "#quero-ir" ? "wishlist" : "visited"));
  const [selectedCategory, setSelectedCategory] = useState("Todos");
  const [wishlistCategory, setWishlistCategory] = useState("Todos");
  const [selectedRestaurantId, setSelectedRestaurantId] = useState(null);
  const [adminOpen, setAdminOpen] = useState(false);
  const [canPost, setCanPost] = useState(false);
  const logoTapsRef = useRef([]);

  // The post button only shows on a phone that already holds a token; the first setup hides behind
  // tapping the logo, so people who install the APK never meet the admin screen.
  useEffect(() => {
    if (isNative && !adminOpen) hasToken().then(setCanPost);
  }, [adminOpen]);

  const handleLogoTap = useCallback(() => {
    if (!isNative) return;
    const now = Date.now();
    const recent = [...logoTapsRef.current.filter((time) => now - time < SECRET_WINDOW_MS), now];
    logoTapsRef.current = recent;
    if (recent.length >= SECRET_TAPS) {
      logoTapsRef.current = [];
      setAdminOpen(true);
    }
  }, []);

  const visitedRestaurants = useMemo(() => reviews.filter((review) => review.status === "visited"), [reviews]);
  const wishlistRestaurants = useMemo(() => reviews.filter((review) => review.status === "wishlist"), [reviews]);

  const closeAdmin = useCallback(() => setAdminOpen(false), []);

  const handlePublished = useCallback(
    (result, photoDataUrl) => {
      replaceReviews(result.reviews, { entryId: result.entry.id, photoDataUrl });
      setView("visited");
      setSelectedCategory("Todos");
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

  const filteredWishlist = useMemo(() => {
    if (wishlistCategory === "Todos") {
      return wishlistRestaurants;
    }
    return wishlistRestaurants.filter((restaurant) => restaurant.category === wishlistCategory);
  }, [wishlistCategory, wishlistRestaurants]);

  const filteredRestaurants = useMemo(() => {
    if (selectedCategory === "Todos") {
      return visitedRestaurants;
    }

    return visitedRestaurants.filter((restaurant) => restaurant.category === selectedCategory);
  }, [selectedCategory, visitedRestaurants]);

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
      <Header onPostReview={canPost ? () => setAdminOpen(true) : undefined} onLogoTap={handleLogoTap} />

      <div className="view-tabs" role="tablist" aria-label="Trocar visualização">
        <button
          type="button"
          role="tab"
          aria-selected={view === "visited"}
          className={`view-tab ${view === "visited" ? "view-tab--active" : ""}`}
          onClick={() => setView("visited")}
        >
          Avaliados ({visitedRestaurants.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={view === "wishlist"}
          className={`view-tab ${view === "wishlist" ? "view-tab--active" : ""}`}
          onClick={() => setView("wishlist")}
        >
          Quero ir ({wishlistRestaurants.length})
        </button>
        {isNative || isInstalledWebApp ? null : (
          <a className="view-tab" href="/app">
            Baixar app
          </a>
        )}
      </div>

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

      {adminOpen ? <AdminPanel reviews={reviews} onClose={closeAdmin} onPublished={handlePublished} /> : null}
    </main>
  );
}

export default App;
