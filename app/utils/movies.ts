export type MovieSummary = {
  id: number
  name: string | null
  origin_name: string | null
  year: number | null
  type: string | null
  age: string | null
  quality: string | null
  poster: string | null
  genre_text: string | null
  country_text: string | null
};

export type MovieDetails = MovieSummary & {
  iframe_url: string | null
  trailer: string | null
  imdb: number | null
  imdb_id: string | null
  kinopoisk: number | null
  kinopoisk_id: string | null
  seasons_count: number
  episodes_count: number
  genres: string[]
  countries: string[]
};

export const movieTypeLabels: Record<string, string> = {
  'film': 'Фильм',
  'series': 'Сериал',
  'cartoon': 'Мультфильм',
  'cartoon-series': 'Мультсериал',
  'anime-series': 'Аниме-сериал',
  'anime-film': 'Аниме',
  'tv-show': 'ТВ-шоу',
};

export const movieTypePluralLabels: Record<string, string> = {
  'film': 'Фильмы',
  'series': 'Сериалы',
  'cartoon': 'Мультфильмы',
  'cartoon-series': 'Мультсериалы',
  'anime-series': 'Аниме-сериалы',
  'anime-film': 'Аниме',
  'tv-show': 'ТВ-шоу',
};

export function movieTypeLabel(type: string | null | undefined) {
  return type ? movieTypeLabels[type] ?? type : '';
}

export function movieTitle(movie: Pick<MovieSummary, 'id' | 'name' | 'origin_name'>) {
  return movie.name || movie.origin_name || `#${movie.id}`;
}

// "FHD (1080p)" -> "FHD"
export function shortQuality(quality: string | null | undefined) {
  return quality?.trim().split(' ')[0] ?? '';
}

// Intl is avoided on purpose: the Workers runtime and browsers group digits differently, which breaks hydration.
export function formatCount(value: number) {
  return String(Math.trunc(value)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}
