<script setup lang="ts">
import type { MovieDetails } from '~/utils/movies';


const route = useRoute();
const router = useRouter();
const id = computed(() => String(route.params.id));

const { data: movie, error } = await useFetch<MovieDetails>(() => `/api/movies/${id.value}`);

if (error.value) {
  throw createError({
    statusCode: error.value.statusCode || 404,
    statusMessage: error.value.statusMessage || 'Movie not found',
  });
}

const hasPosterError = ref(false);

const title = computed(() => (movie.value ? movieTitle(movie.value) : 'Фильм'));

const originalTitle = computed(() => {
  const originName = movie.value?.origin_name;

  return originName && originName !== title.value ? originName : '';
});

const eyebrow = computed(() => [
  movieTypeLabel(movie.value?.type),
  movie.value?.year,
  movie.value?.age,
].filter(Boolean) as (string | number)[]);

const kinopoiskUrl = computed(() => (movie.value?.kinopoisk_id ?
  `https://www.kinopoisk.ru/film/${movie.value.kinopoisk_id}/` :
  undefined));

const imdbUrl = computed(() => (movie.value?.imdb_id ?
  `https://www.imdb.com/title/tt${movie.value.imdb_id}/` :
  undefined));

const ratings = computed(() => [
  { label: 'Кинопоиск', score: Number(movie.value?.kinopoisk ?? 0), url: kinopoiskUrl.value },
  { label: 'IMDb', score: Number(movie.value?.imdb ?? 0), url: imdbUrl.value },
]
  .filter(rating => rating.score > 0)
  .map(rating => ({ ...rating, score: rating.score.toFixed(1) })));

const facts = computed(() => [
  movie.value?.quality && { label: 'Качество', value: movie.value.quality },
  movie.value?.age && { label: 'Возраст', value: movie.value.age },
  movie.value?.seasons_count && { label: 'Сезоны', value: movie.value.seasons_count },
  movie.value?.episodes_count && { label: 'Эпизоды', value: movie.value.episodes_count },
].filter(Boolean) as { label: string, value: string | number }[]);

// Returning through history keeps the catalog filters and page the visitor came from.
function goBack() {
  if (window.history.state?.back) {
    router.back();

    return;
  }

  router.push('/');
}

useSeoMeta({
  title,
  description: () => [originalTitle.value, movie.value?.year].filter(Boolean).join(' · '),
});
</script>

<template>
  <div
    v-if="movie"
    class="relative"
  >
    <div
      aria-hidden="true"
      class="pointer-events-none absolute inset-x-0 top-0 h-[680px] overflow-hidden mask-b-from-10% mask-b-to-100%"
    >
      <img
        v-if="movie.poster && !hasPosterError"
        :src="movie.poster"
        alt=""
        class="size-full scale-110 object-cover opacity-10 blur-3xl"
        @error="hasPosterError = true"
      >
    </div>

    <UContainer class="relative max-w-[1400px] pb-16 pt-6 sm:pt-8">
      <a
        href="/"
        class="-ms-1 inline-flex items-center gap-2 rounded-md p-1 font-mono text-[11px] uppercase tracking-[0.2em] text-muted outline-primary/60 transition-colors hover:text-primary focus-visible:outline-2"
        @click.prevent="goBack"
      >
        <UIcon
          name="i-lucide-arrow-left"
          class="size-4"
        />

        Каталог
      </a>

      <header class="mt-6 max-w-5xl">
        <p
          v-if="eyebrow.length"
          class="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs uppercase tracking-[0.18em] text-primary"
        >
          <template
            v-for="(item, index) in eyebrow"
            :key="item"
          >
            <span
              v-if="index > 0"
              class="text-dimmed"
            >/</span>

            <span>{{ item }}</span>
          </template>
        </p>

        <h1 class="mt-3 font-display text-4xl font-medium uppercase leading-[1.05] tracking-wide text-highlighted sm:text-6xl">
          {{ title }}
        </h1>

        <p
          v-if="originalTitle"
          class="mt-3 text-base text-muted sm:text-lg"
        >
          {{ originalTitle }}
        </p>
      </header>

      <section class="mt-8">
        <div
          v-if="movie.iframe_url"
          class="mx-auto max-w-[calc((100dvh-6rem)*16/9)] overflow-hidden rounded-xl bg-black shadow-2xl shadow-black/80 ring-1 ring-white/5"
        >
          <iframe
            :src="movie.iframe_url"
            :title="title"
            allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
            allowfullscreen
            class="block aspect-video w-full"
          />
        </div>

        <div
          v-else
          class="grid aspect-video place-items-center rounded-xl border border-dashed border-accented px-6 text-center"
        >
          <div>
            <UIcon
              name="i-lucide-video-off"
              class="size-10 text-dimmed"
            />

            <h2 class="mt-4 font-display text-2xl uppercase tracking-wide text-highlighted">
              Плеер не найден
            </h2>

            <p class="mt-2 text-sm text-muted">
              Для этой записи нет источника видео.
            </p>
          </div>
        </div>
      </section>

      <section class="mt-10 grid gap-8 sm:grid-cols-[160px_minmax(0,1fr)] lg:grid-cols-[180px_minmax(0,1fr)_260px] lg:gap-10">
        <div class="hidden sm:block">
          <div class="overflow-hidden rounded-lg bg-elevated ring-1 ring-white/5">
            <img
              v-if="movie.poster && !hasPosterError"
              :src="movie.poster"
              :alt="title"
              class="aspect-2/3 w-full object-cover brightness-[.78]"
            >

            <div
              v-else
              class="grid aspect-2/3 place-items-center text-dimmed"
            >
              <UIcon
                name="i-lucide-film"
                class="size-8"
              />
            </div>
          </div>
        </div>

        <div class="min-w-0 space-y-7">
          <div v-if="movie.genres.length">
            <h2 class="font-mono text-[11px] uppercase tracking-[0.2em] text-dimmed">
              Жанры
            </h2>

            <div class="mt-3 flex flex-wrap gap-2">
              <NuxtLink
                v-for="genre in movie.genres"
                :key="genre"
                :to="{ path: '/', query: { genre } }"
                class="rounded-full border border-accented px-3 py-1 text-sm text-toned outline-primary/60 transition-colors hover:border-primary/70 hover:text-primary focus-visible:outline-2"
              >
                {{ genre }}
              </NuxtLink>
            </div>
          </div>

          <div v-if="movie.countries.length">
            <h2 class="font-mono text-[11px] uppercase tracking-[0.2em] text-dimmed">
              Страны
            </h2>

            <div class="mt-3 flex flex-wrap gap-2">
              <NuxtLink
                v-for="country in movie.countries"
                :key="country"
                :to="{ path: '/', query: { country } }"
                class="rounded-full border border-accented px-3 py-1 text-sm text-toned outline-primary/60 transition-colors hover:border-primary/70 hover:text-primary focus-visible:outline-2"
              >
                {{ country }}
              </NuxtLink>
            </div>
          </div>

          <dl
            v-if="facts.length"
            class="grid grid-cols-2 gap-x-8 gap-y-5 border-t border-default pt-7 sm:grid-cols-4"
          >
            <div
              v-for="fact in facts"
              :key="fact.label"
              class="min-w-0"
            >
              <dt class="font-mono text-[11px] uppercase tracking-[0.2em] text-dimmed">
                {{ fact.label }}
              </dt>

              <dd class="mt-1.5 truncate text-base font-medium text-highlighted">
                {{ fact.value }}
              </dd>
            </div>
          </dl>
        </div>

        <aside class="space-y-3 sm:col-span-2 lg:col-span-1">
          <component
            :is="rating.url ? 'a' : 'div'"
            v-for="rating in ratings"
            :key="rating.label"
            :href="rating.url"
            :target="rating.url ? '_blank' : undefined"
            :rel="rating.url ? 'noopener' : undefined"
            class="group flex items-center justify-between rounded-xl bg-elevated/60 px-4 py-3 outline-primary/60 ring-1 ring-default transition focus-visible:outline-2"
            :class="{ 'hover:ring-primary/60': rating.url }"
          >
            <span class="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.2em] text-muted">
              {{ rating.label }}

              <UIcon
                v-if="rating.url"
                name="i-lucide-arrow-up-right"
                class="size-3.5 text-dimmed transition-colors group-hover:text-primary"
              />
            </span>

            <span class="font-display text-3xl font-medium leading-none text-highlighted">
              {{ rating.score }}
            </span>
          </component>

          <UButton
            v-if="movie.trailer"
            :to="movie.trailer"
            target="_blank"
            color="neutral"
            variant="outline"
            icon="i-lucide-clapperboard"
            size="lg"
            block
          >
            Трейлер
          </UButton>

          <UButton
            v-if="movie.iframe_url"
            :to="movie.iframe_url"
            target="_blank"
            color="neutral"
            variant="ghost"
            icon="i-lucide-external-link"
            size="lg"
            block
          >
            Плеер в новой вкладке
          </UButton>
        </aside>
      </section>
    </UContainer>
  </div>
</template>
