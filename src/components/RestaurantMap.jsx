import L from "leaflet";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";
import "maplibre-gl/dist/maplibre-gl.css";
import "@maplibre/maplibre-gl-leaflet";
import { useEffect } from "react";
import { MapContainer, Marker, Popup, useMap } from "react-leaflet";
import MarkerClusterGroup from "react-leaflet-cluster";
import { ClosedTag } from "./ClosedTag";
import { PlacePhoto } from "./PlacePhoto";
import { RatingMeter, Score } from "./Rating";

const STYLE_URL = "https://tiles.openfreemap.org/styles/positron";
const STYLE_ATTRIBUTION =
  '&copy; <a href="https://openfreemap.org">OpenFreeMap</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

function VectorBasemap() {
  const map = useMap();

  useEffect(() => {
    const glLayer = L.maplibreGL({
      style: STYLE_URL,
      attribution: STYLE_ATTRIBUTION,
    }).addTo(map);

    return () => {
      glLayer.remove();
    };
  }, [map]);

  return null;
}

function createClusterIcon(cluster) {
  const count = cluster.getChildCount();
  const size = count < 10 ? 40 : count < 30 ? 48 : 56;

  return L.divIcon({
    className: "restaurant-cluster-marker__container",
    html: `<div class="restaurant-cluster-marker">${count}</div>`,
    iconSize: [size, size],
  });
}

function buildMarkerIcon(restaurant, isSelected) {
  const safeName = restaurant.name.replace(/"/g, "&quot;");
  const logo = restaurant.mapLogoUrl || restaurant.imageUrl;

  const classNames = [
    "restaurant-logo-marker",
    isSelected && "restaurant-logo-marker--selected",
    restaurant.closed && "restaurant-logo-marker--closed",
  ]
    .filter(Boolean)
    .join(" ");

  return L.divIcon({
    className: "restaurant-logo-marker__container",
    html: `
      <div class="${classNames}">
        <img src="${logo}" alt="Logo ${safeName}" onerror="this.onerror=null;this.src='/images/placeholder-restaurant.svg';" />
      </div>
    `,
    iconSize: [54, 54],
    iconAnchor: [27, 27],
    popupAnchor: [0, -20],
  });
}

export function RestaurantMap({ restaurants, selectedRestaurantId, onSelectRestaurant, onOpenReview }) {
  const center = [-15.793889, -47.882778];

  return (
    <div className="map-wrapper">
      <MapContainer
        center={center}
        zoom={12}
        maxZoom={19}
        scrollWheelZoom
        dragging={!L.Browser.mobile}
        className="map"
      >
        <VectorBasemap />

        <MarkerClusterGroup
          iconCreateFunction={createClusterIcon}
          maxClusterRadius={60}
          spiderfyOnMaxZoom
          showCoverageOnHover={false}
        >
          {restaurants.map((restaurant) => (
            <Marker
              key={restaurant.id}
              position={[restaurant.coordinates.lat, restaurant.coordinates.lng]}
              icon={buildMarkerIcon(restaurant, selectedRestaurantId === restaurant.id)}
              eventHandlers={{
                click: () => onSelectRestaurant(restaurant.id),
              }}
            >
              <Popup>
                <div className="map-popup">
                  <PlacePhoto src={restaurant.imageUrl} alt={`Foto do ${restaurant.name}`} className="map-popup__photo" />
                  <div className="map-popup__head">
                    <div>
                      <p className="place-name">{restaurant.name}</p>
                      <p className="place-meta">{restaurant.neighborhood}</p>
                    </div>
                    <Score rating={restaurant.rating} />
                  </div>
                  <RatingMeter rating={restaurant.rating} />
                  {restaurant.closed ? <ClosedTag /> : null}
                  <button type="button" className="btn btn--small" onClick={() => onOpenReview(restaurant.id)}>
                    Ver review
                  </button>
                </div>
              </Popup>
            </Marker>
          ))}
        </MarkerClusterGroup>
      </MapContainer>
    </div>
  );
}
