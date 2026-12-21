import { Capacitor } from "@capacitor/core";
import { useCallback, useEffect, useMemo, useState } from "react";
import bundledReviews from "./reviews.json";

export const SITE_URL = "https://byte-bite-nine.vercel.app";
const CACHE_KEY = "byteBite.reviews";
const bundledImages = new Set(bundledReviews.flatMap((item) => [item.imageUrl, item.mapLogoUrl]));

function readCache() {
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY));
    return Array.isArray(cached) ? cached : null;
  } catch {
    return null;
  }
}

function writeCache(reviews) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(reviews));
  } catch {
    // A full quota only costs the offline copy; the bundled list still works.
  }
}

// The APK ships the photos it was built with; anything newer is served by the site.
function resolveAsset(path, localPhoto) {
  if (localPhoto) return localPhoto;
  if (!path || bundledImages.has(path) || /^https?:/.test(path)) return path;
  return `${SITE_URL}${path}`;
}

export function useReviews() {
  const isNative = Capacitor.isNativePlatform();
  const [reviews, setReviews] = useState(() => (isNative && readCache()) || bundledReviews);
  const [localPhotos, setLocalPhotos] = useState({});

  useEffect(() => {
    if (!isNative) return undefined;
    const controller = new AbortController();
    fetch(`${SITE_URL}/reviews.json`, { cache: "no-store", signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((remote) => {
        if (!Array.isArray(remote) || remote.length === 0) return;
        setReviews(remote);
        writeCache(remote);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [isNative]);

  const replaceReviews = useCallback((next, { entryId, photoDataUrl } = {}) => {
    setReviews(next);
    writeCache(next);
    if (entryId && photoDataUrl) {
      setLocalPhotos((current) => ({ ...current, [entryId]: photoDataUrl }));
    }
  }, []);

  const resolved = useMemo(
    () =>
      reviews.map((item) => ({
        ...item,
        imageUrl: resolveAsset(item.imageUrl, localPhotos[item.id]),
        mapLogoUrl: resolveAsset(item.mapLogoUrl || item.imageUrl, localPhotos[item.id]),
      })),
    [reviews, localPhotos]
  );

  return { reviews: resolved, replaceReviews };
}
