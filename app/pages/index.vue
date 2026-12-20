<script setup lang="ts">
import type { LocationQueryValue } from 'vue-router';
import type { MovieSummary } from '~/utils/movies';


type FilterOption = {
  value: string
  count: number
};

type FilterKey = 'q' | 'type' | 'genre' | 'country' | 'year';

type Filters = Record<FilterKey, string> & {
  page: number
};

const route = useRoute();
const router = useRouter();

const pageSize = 24;
const searchDebounceMs = 300;

function queryString(value: LocationQueryValue | LocationQueryValue[] | undefined) {
  const first = Array.isArray(value) ? value[0] : value;

  return String(first ?? '');
}

function queryPage(value: LocationQueryValue | LocationQueryValue[] | undefined) {
  const parsed = Number.parseInt(queryString(value), 10);

  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

const filters = computed<Filters>(() => ({
  q: queryString(route.query.q),
  type: queryString(route.query.type),
  genre: queryString(route.query.genre),
  country: queryString(route.query.country),
  year: queryString(route.query.year),
  page: queryPage(route.query.page),
}));

const searchInput = useTemplateRef<{ inputRef: HTMLInputElement | null }>('searchInput');
const search = ref(filters.value.q);

let searchTimer: ReturnType<typeof setTimeout> | undefined;
let lastPushedSearch = filters.value.q;

// Skip echoes of our own navigation so the route does not overwrite text typed in the meantime.
watch(() => filters.value.q, (value) => {
  if (value !== lastPushedSearch) {
    lastPushedSearch = value;
    search.value = value;
  }
});

watch(search, (value) => {
  clearTimeout(searchTimer);

  searchTimer = setTimeout(() => {
    if (value !== filters.value.q) {
      lastPushedSearch = value;
      setFilter('q', value);
    }
  }, searchDebounceMs);
});

onBeforeUnmount(() => {
  clearTimeout(searchTimer);
});

defineShortcuts({
  '/': () => {
    searchInput.value?.inputRef?.focus();
  },
});

const { data: filterData } = await useFetch('/api/filters');

const queryParams = computed(() => ({
  q: filters.value.q || undefined,
  type: filters.value.type || undefined,
  genre: filters.value.genre || undefined,
  country: filters.value.country || undefined,
  year: filters.value.year || undefined,
  page: filters.value.page,
  limit: pageSize,
}));

const { data, status } = await useFetch('/api/movies', {
  query: queryParams,
  watch: [queryParams],
});

const typeTabs = computed(() => {
  const types = (filterData.value?.types ?? []) as FilterOption[];
  const totalCount = types.reduce((sum, item) => sum + item.count, 0);

  return [
    { value: '', label: 'Все', count: totalCount },
    ...types.map(item => ({
      value: item.value,
      label: movieTypePluralLabels[item.value] ?? item.value,
      count: item.count,
    })),
  ].map(tab => ({
    ...tab,
    count: formatCount(tab.count),
    isActive: tab.value === filters.value.type,
  }));
});

const genreOptions = computed(() => ((filterData.value?.genres ?? []) as FilterOption[]).map(item => item.value));
const countryOptions = computed(() => ((filterData.value?.countries ?? []) as FilterOption[]).map(item => item.value));

const yearOptions = computed(() => {
  const max = Number(filterData.value?.years?.max ?? new Date().getFullYear());
  const min = Number(filterData.value?.years?.min ?? 1895);

  return Array.from({ length: max - min + 1 }, (_, index) => String(max - index));
});

const movies = computed<MovieSummary[]>(() => (data.value?.items ?? []) as MovieSummary[]);
const total = computed(() => Number(data.value?.total ?? 0));
const isLoading = computed(() => status.value === 'pending');

const hasActiveFilters = computed(() => Boolean(
  filters.value.q || filters.value.type || filters.value.genre || filters.value.country || filters.value.year,
));

const heading = computed(() => movieTypePluralLabels[filters.value.type] ?? 'Каталог');

const countLine = computed(() => (hasActiveFilters.value ?
  `Найдено: ${formatCount(total.value)}` :
  `${formatCount(total.value)} в каталоге`));

const selectUi = {
  base: 'h-10 rounded-full bg-elevated/60 px-4 text-sm ring-default data-[state=open]:ring-accented',
  placeholder: 'text-muted',
  content: 'min-w-56',
};

function activeSelectClass(value: string) {
  return value ? 'ring-primary/60 text-highlighted' : '';
}

function navigate(next: Filters) {
  router.replace({
    query: {
      q: next.q || undefined,
      type: next.type || undefined,
      genre: next.genre || undefined,
      country: next.country || undefined,
      year: next.year || undefined,
      page: next.page > 1 ? String(next.page) : undefined,
    },
  });
}

function setFilter(key: FilterKey, value: string | null | undefined) {
  navigate({ ...filters.value, [key]: value ?? '', page: 1 });
}

function resetFilters() {
  navigate({
    q: '',
    type: '',
    genre: '',
    country: '',
    year: '',
    page: 1,
  });
}

function setPage(page: number) {
  navigate({ ...filters.value, page });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

useSeoMeta({
  title: 'Black Reel',
  description: 'You didn’t see it here.',
});
</script>

<template>
  <UContainer class="max-w-[1400px] pb-16 pt-8 sm:pt-12">
    <header class="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <h1 class="font-display text-4xl font-medium uppercase leading-none tracking-wide text-highlighted sm:text-6xl">
        {{ heading }}
      </h1>

      <p class="font-mono text-xs uppercase tracking-[0.18em] text-dimmed sm:pb-1.5">
        {{ countLine }}
      </p>
    </header>

    <section class="mt-6 space-y-4 sm:mt-8">
      <UInput
        ref="searchInput"
        v-model="search"
        icon="i-lucide-search"
        placeholder="Название фильма или сериала"
        size="xl"
        class="w-full"
        :ui="{
          base: 'h-14 rounded-xl bg-elevated/50 ps-12 text-base ring-default placeholder:text-dimmed sm:text-lg',
          leading: 'ps-4',
          trailing: 'pe-3',
        }"
      >
        <template #trailing>
          <UButton
            v-if="search"
            icon="i-lucide-x"
            color="neutral"
            variant="ghost"
            size="sm"
            aria-label="Очистить поиск"
            @click="search = ''"
          />

          <UKbd
            v-else
            value="/"
            class="hidden sm:inline-flex"
          />
        </template>
      </UInput>

      <nav
        aria-label="Тип"
        class="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0"
      >
        <button
          v-for="tab in typeTabs"
          :key="tab.value"
          type="button"
          :aria-pressed="tab.isActive"
          class="flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-full px-3.5 text-sm font-medium outline-primary/60 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
          :class="tab.isActive ? 'bg-accented text-highlighted' : 'text-muted hover:bg-elevated hover:text-highlighted'"
          @click="setFilter('type', tab.value)"
        >
          {{ tab.label }}

          <span
            class="font-mono text-[11px] font-normal"
            :class="tab.isActive ? 'opacity-70' : 'text-dimmed'"
          >
            {{ tab.count }}
          </span>
        </button>
      </nav>

      <div class="grid grid-cols-2 items-center gap-2.5 sm:flex sm:flex-wrap">
        <USelectMenu
          :modelValue="filters.genre || undefined"
          :items="genreOptions"
          :searchInput="{ placeholder: 'Найти жанр' }"
          placeholder="Жанр"
          clear
          :content="{ align: 'start' }"
          :ui="selectUi"
          class="w-full sm:w-44"
          :class="activeSelectClass(filters.genre)"
          @update:model-value="setFilter('genre', $event)"
        />

        <USelectMenu
          :modelValue="filters.country || undefined"
          :items="countryOptions"
          :searchInput="{ placeholder: 'Найти страну' }"
          placeholder="Страна"
          clear
          :content="{ align: 'start' }"
          :ui="selectUi"
          class="w-full sm:w-44"
          :class="activeSelectClass(filters.country)"
          @update:model-value="setFilter('country', $event)"
        />

        <USelectMenu
          :modelValue="filters.year || undefined"
          :items="yearOptions"
          :searchInput="{ placeholder: 'Год' }"
          placeholder="Год"
          clear
          :content="{ align: 'start' }"
          :ui="selectUi"
          class="w-full sm:w-32"
          :class="activeSelectClass(filters.year)"
          @update:model-value="setFilter('year', $event)"
        />

        <UButton
          v-if="hasActiveFilters"
          color="neutral"
          variant="link"
          icon="i-lucide-rotate-ccw"
          class="justify-self-start text-muted hover:text-highlighted"
          @click="resetFilters"
        >
          Сбросить
        </UButton>
      </div>
    </section>

    <section class="mt-10">
      <div
        v-if="movies.length"
        class="grid grid-cols-2 gap-x-4 gap-y-8 transition-opacity duration-200 sm:grid-cols-3 sm:gap-x-5 md:grid-cols-4 lg:grid-cols-6"
        :class="{ 'pointer-events-none opacity-40': isLoading }"
        :aria-busy="isLoading"
      >
        <MovieCard
          v-for="movie in movies"
          :key="movie.id"
          :movie="movie"
        />
      </div>

      <div
        v-else-if="isLoading"
        class="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-5 md:grid-cols-4 lg:grid-cols-6"
      >
        <div
          v-for="item in pageSize"
          :key="item"
        >
          <USkeleton class="aspect-2/3 rounded-lg" />

          <USkeleton class="mt-3 h-4 w-4/5" />

          <USkeleton class="mt-2 h-3 w-2/5" />
        </div>
      </div>

      <div
        v-else
        class="grid place-items-center rounded-2xl border border-dashed border-accented px-6 py-20 text-center"
      >
        <UIcon
          name="i-lucide-film"
          class="size-10 text-dimmed"
        />

        <h2 class="mt-4 font-display text-3xl uppercase tracking-wide text-highlighted">
          Плёнка не найдена
        </h2>

        <p class="mt-2 text-sm text-muted">
          Измени запрос или сбрось часть фильтров.
        </p>

        <UButton
          v-if="hasActiveFilters"
          color="neutral"
          variant="outline"
          class="mt-6"
          @click="resetFilters"
        >
          Сбросить всё
        </UButton>
      </div>

      <div
        v-if="total > pageSize"
        class="mt-12 flex justify-center"
      >
        <UPagination
          :page="filters.page"
          :total="total"
          :itemsPerPage="pageSize"
          :siblingCount="1"
          showEdges
          color="neutral"
          variant="ghost"
          activeColor="neutral"
          activeVariant="subtle"
          @update:page="setPage"
        />
      </div>
    </section>
  </UContainer>
</template>
