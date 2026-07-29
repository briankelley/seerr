import type { User } from '@server/entity/User';
import { Permission } from '@server/lib/permissions';

// Ordered least → most restricted-content. A cap admits its own tier and
// everything before it. Anything beyond the list (NC-17, adult, unrated)
// is blocked whenever a cap is set.
export const MOVIE_RATING_ORDER = ['G', 'PG', 'PG-13', 'R'];
export const TV_RATING_ORDER = [
  'TV-Y',
  'TV-Y7',
  'TV-G',
  'TV-PG',
  'TV-14',
  'TV-MA',
];

export const DEFAULT_MAX_MOVIE_RATING = 'R';
export const DEFAULT_MAX_TV_RATING = 'TV-MA';

export interface RatingCaps {
  maxMovieRating?: string;
  maxTvRating?: string;
}

// Effective caps for a user:
// - explicit value stored on the user → that cap
// - explicit empty string stored on the user → unrestricted (admin choice)
// - nothing stored → R / TV-MA for everyone except users who can manage users
export const getEffectiveRatingCaps = (user?: User): RatingCaps => {
  if (!user) {
    return {};
  }

  const isAdmin = user.hasPermission(Permission.MANAGE_USERS);

  const resolve = (
    stored: string | null | undefined,
    fallback: string
  ): string | undefined => {
    if (stored === '') {
      return undefined;
    }
    if (stored) {
      return stored;
    }
    return isAdmin ? undefined : fallback;
  };

  return {
    maxMovieRating: resolve(
      user.settings?.maxMovieRating,
      DEFAULT_MAX_MOVIE_RATING
    ),
    maxTvRating: resolve(user.settings?.maxTvRating, DEFAULT_MAX_TV_RATING),
  };
};

// Unrated/unknown certifications fail closed: a missing rating is not a pass.
export const isMovieRatingAllowed = (
  certification: string | undefined,
  cap?: string
): boolean => {
  if (!cap) {
    return true;
  }

  const capIndex = MOVIE_RATING_ORDER.indexOf(cap);
  const certIndex = MOVIE_RATING_ORDER.indexOf(certification ?? '');

  if (capIndex === -1) {
    // Unknown cap value stored — be safe and only admit fully-rated G content.
    return certIndex === 0;
  }

  return certIndex !== -1 && certIndex <= capIndex;
};

export const isTvRatingAllowed = (
  rating: string | undefined,
  cap?: string
): boolean => {
  if (!cap) {
    return true;
  }

  const capIndex = TV_RATING_ORDER.indexOf(cap);
  const ratingIndex = TV_RATING_ORDER.indexOf(rating ?? '');

  if (capIndex === -1) {
    return ratingIndex === 0;
  }

  return ratingIndex !== -1 && ratingIndex <= capIndex;
};

// Extract the US theatrical certification from a TMDB movie release_dates
// append (prefers theatrical release types, falls back to any non-empty).
export const getUsMovieCertification = (releaseDates?: {
  results: {
    iso_3166_1: string;
    release_dates: { certification: string; type: number }[];
  }[];
}): string | undefined => {
  const usRelease = releaseDates?.results.find(
    (r) => r.iso_3166_1 === 'US'
  )?.release_dates;

  if (!usRelease?.length) {
    return undefined;
  }

  const theatrical = usRelease.find(
    (r) => r.certification && (r.type === 3 || r.type === 2)
  );

  return (
    theatrical?.certification ||
    usRelease.find((r) => r.certification)?.certification ||
    undefined
  );
};

// Extract the US rating from a TMDB TV content_ratings append.
export const getUsTvRating = (contentRatings?: {
  results: { iso_3166_1: string; rating: string }[];
}): string | undefined => {
  return (
    contentRatings?.results.find((r) => r.iso_3166_1 === 'US')?.rating ||
    undefined
  );
};
