/**
 * haversine.ts
 *
 * Pure haversine distance helper.
 * Uses the WGS-84 mean Earth radius of 6,371,000 m.
 * Returns the great-circle distance in metres between two WGS-84 points.
 */

const EARTH_RADIUS_M = 6_371_000;

/**
 * Returns the great-circle distance in metres between two lat/lon points.
 * Inputs must be in decimal degrees.
 */
export function distanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const toRad = (deg: number): number => (deg * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const sinDLat = Math.sin(dLat / 2);
  const sinDLon = Math.sin(dLon / 2);

  const a =
    sinDLat * sinDLat +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * sinDLon * sinDLon;

  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(a));
}
