import { Issue, LocationData } from '../types';

export interface AuthorityInfo {
  organization: string;
  department: string;
  category: 'Roads' | 'Sanitation' | 'Water' | 'Electricity' | 'Public Safety' | 'General';
  slaHours: number;
}

/**
 * Derives responsible municipal organization and department based on issue description and location
 */
export const getResponsibleAuthority = (
  description: string,
  location?: LocationData
): AuthorityInfo => {
  const text = (description || '').toLowerCase();
  const city = (location?.city || '').toLowerCase();
  const state = (location?.state || '').toLowerCase();

  // Determine Category
  let category: AuthorityInfo['category'] = 'General';
  let department = 'Civic Works & Maintenance';
  let slaHours = 72;

  if (
    text.includes('pothole') ||
    text.includes('road') ||
    text.includes('asphalt') ||
    text.includes('footpath') ||
    text.includes('walkway') ||
    text.includes('crater') ||
    text.includes('speed breaker')
  ) {
    category = 'Roads';
    department = 'Roads & Bridges Department';
    slaHours = 48;
  } else if (
    text.includes('garbage') ||
    text.includes('waste') ||
    text.includes('trash') ||
    text.includes('dump') ||
    text.includes('bin') ||
    text.includes('sewage') ||
    text.includes('cleaning')
  ) {
    category = 'Sanitation';
    department = 'Solid Waste Management & Sanitation';
    slaHours = 24;
  } else if (
    text.includes('water') ||
    text.includes('leak') ||
    text.includes('pipe') ||
    text.includes('drain') ||
    text.includes('overflow') ||
    text.includes('pipeline') ||
    text.includes('tap')
  ) {
    category = 'Water';
    department = 'Water Supply & Sewerage Board';
    slaHours = 36;
  } else if (
    text.includes('light') ||
    text.includes('dark') ||
    text.includes('electric') ||
    text.includes('pole') ||
    text.includes('wire') ||
    text.includes('transformer') ||
    text.includes('power')
  ) {
    category = 'Electricity';
    department = 'Public Lighting & Electrical Division';
    slaHours = 24;
  }

  // Determine Organization based on geography
  let organization = 'Municipal Corporation';

  if (city.includes('chennai') || state.includes('tamil nadu')) {
    if (category === 'Water') {
      organization = 'Chennai Metropolitan Water Supply and Sewerage Board (CMWSSB)';
    } else if (category === 'Electricity') {
      organization = 'Tamil Nadu Generation and Distribution Corporation (TANGEDCO)';
    } else {
      organization = 'Greater Chennai Corporation (GCC)';
    }
  } else if (city.includes('mumbai') || state.includes('maharashtra')) {
    organization = 'Brihanmumbai Municipal Corporation (BMC)';
  } else if (city.includes('delhi')) {
    organization = 'Municipal Corporation of Delhi (MCD)';
  } else if (city.includes('bengaluru') || city.includes('bangalore')) {
    organization = 'Bruhat Bengaluru Mahanagara Palike (BBMP)';
  } else if (city.includes('hyderabad')) {
    organization = 'Greater Hyderabad Municipal Corporation (GHMC)';
  } else if (location?.city) {
    organization = `${location.city} Municipal Corporation`;
  }

  return {
    organization,
    department,
    category,
    slaHours,
  };
};

/**
 * Calculate distance in meters or kilometers between two coordinates using Haversine formula
 */
export const calculateDistance = (
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): { distance: number; unit: 'm' | 'km'; formatted: string } => {
  const R = 6371e3; // metres
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  const distanceInMeters = R * c;

  if (distanceInMeters < 1000) {
    return {
      distance: Math.round(distanceInMeters),
      unit: 'm',
      formatted: `${Math.round(distanceInMeters)}m away`,
    };
  }

  const distanceInKm = (distanceInMeters / 1000).toFixed(1);
  return {
    distance: parseFloat(distanceInKm),
    unit: 'km',
    formatted: `${distanceInKm}km away`,
  };
};

/**
 * Detect potential duplicate issues in memory from the existing issues list
 */
export const findPotentialDuplicates = (
  newDesc: string,
  newLat: number,
  newLng: number,
  existingIssues: Issue[]
): Array<{ issue: Issue; similarity: number; distanceFormatted: string }> => {
  if (!newDesc.trim() || !newLat || !newLng || !existingIssues.length) return [];

  const newWords = new Set(
    newDesc
      .toLowerCase()
      .replace(/[^\w\s]/g, '')
      .split(/\s+/)
      .filter((w) => w.length > 2)
  );

  const matches: Array<{ issue: Issue; similarity: number; distanceFormatted: string }> = [];

  for (const issue of existingIssues) {
    if (!issue.location?.latitude || !issue.location?.longitude) continue;

    const { distance, formatted } = calculateDistance(
      newLat,
      newLng,
      issue.location.latitude,
      issue.location.longitude
    );

    // Consider issues within 1.5km
    if (distance <= 1500) {
      const issueWords = new Set(
        issue.description
          .toLowerCase()
          .replace(/[^\w\s]/g, '')
          .split(/\s+/)
          .filter((w) => w.length > 2)
      );

      let commonCount = 0;
      newWords.forEach((w) => {
        if (issueWords.has(w)) commonCount++;
      });

      const totalUnique = new Set([...newWords, ...issueWords]).size;
      const textSimilarity = totalUnique > 0 ? commonCount / totalUnique : 0;

      // Distance score: closer means higher match score
      const distanceFactor = Math.max(0, 1 - distance / 1500);

      // Blended score
      const blendedSimilarity = Math.round((textSimilarity * 0.6 + distanceFactor * 0.4) * 100);

      if (blendedSimilarity >= 45 || commonCount >= 2) {
        matches.push({
          issue,
          similarity: Math.min(98, Math.max(60, blendedSimilarity)),
          distanceFormatted: formatted,
        });
      }
    }
  }

  return matches.sort((a, b) => b.similarity - a.similarity);
};
