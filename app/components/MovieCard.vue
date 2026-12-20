<script setup lang="ts">
import type { MovieSummary } from '~/utils/movies';


const props = defineProps<{
  movie: MovieSummary
}>();

const posterImage = useTemplateRef<HTMLImageElement>('posterImage');
const hasPosterError = ref(false);

const title = computed(() => movieTitle(props.movie));
const quality = computed(() => shortQuality(props.movie.quality));
const meta = computed(() => [
  props.movie.year,
  movieTypeLabel(props.movie.type),
].filter(Boolean).join(' · '));

// The error event can fire before hydration attaches the listener.
onMounted(() => {
  const image = posterImage.value;

  if (image?.complete && image.naturalWidth === 0) {
    hasPosterError.value = true;
  }
});
</script>

<template>
  <NuxtLink
    :to="`/movies/${movie.id}`"
    class="group block rounded-lg outline-primary/60 focus-visible:outline-2 focus-visible:outline-offset-4"
  >
    <div class="relative aspect-2/3 overflow-hidden rounded-lg bg-elevated ring-1 ring-white/5 transition duration-300 group-hover:-translate-y-1 group-hover:ring-white/20">
      <div
        aria-hidden="true"
        class="absolute inset-0 grid place-items-center p-4 text-center"
      >
        <span class="line-clamp-4 font-display text-lg uppercase leading-tight tracking-wide text-dimmed">
          {{ title }}
        </span>
      </div>

      <img
        v-if="movie.poster && !hasPosterError"
        ref="posterImage"
        :src="movie.poster"
        :alt="title"
        loading="lazy"
        decoding="async"
        class="relative size-full object-cover brightness-[.78] transition duration-500 group-hover:scale-[1.04] group-hover:brightness-100"
        @error="hasPosterError = true"
      >

      <span
        v-if="quality"
        class="absolute left-2 top-2 rounded-sm bg-black/70 px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-white/75 backdrop-blur-sm"
      >
        {{ quality }}
      </span>

      <div class="absolute inset-0 flex items-end justify-center bg-linear-to-t from-black/80 via-black/10 to-transparent opacity-0 transition duration-300 group-hover:opacity-100">
        <span class="mb-4 grid size-11 place-items-center rounded-full bg-black/60 text-white/75 ring-1 ring-white/20 backdrop-blur-sm">
          <UIcon
            name="i-lucide-play"
            class="size-5 translate-x-px"
          />
        </span>
      </div>
    </div>

    <h2 class="mt-3 line-clamp-2 text-sm font-medium leading-snug text-highlighted transition-colors">
      {{ title }}
    </h2>

    <p
      v-if="meta"
      class="mt-1 font-mono text-[11px] uppercase tracking-wider text-dimmed"
    >
      {{ meta }}
    </p>
  </NuxtLink>
</template>
