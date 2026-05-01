// ─────────────────────────────────────────
// SERVICE HAVERSINE — HelpMe
// Calcul de distance entre deux coordonnées GPS
// ─────────────────────────────────────────

const EARTH_RADIUS_KM = 6371;

/**
 * Calcule la distance en km entre deux points GPS
 */
function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = deg => (deg * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_KM * c * 10) / 10;
}

/**
 * Filtre et trie une liste de prestataires par distance
 */
function filterByRadius(providers, clientLat, clientLng, radiusKm = 10) {
  return providers
    .map(p => ({
      ...p,
      distance: haversineKm(clientLat, clientLng, parseFloat(p.lat), parseFloat(p.lng)),
    }))
    .filter(p => p.distance <= radiusKm)
    .sort((a, b) => a.distance - b.distance);
}

module.exports = { haversineKm, filterByRadius };