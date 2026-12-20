<script setup lang="ts">
import type { NuxtError } from '#app';


const props = defineProps<{
  error: NuxtError
}>();

const isNotFound = computed(() => props.error.statusCode === 404);
const heading = computed(() => (isNotFound.value ? 'Плёнка не найдена' : 'Проектор заело'));
const text = computed(() => (isNotFound.value ?
  'Такой страницы нет в каталоге. Возможно, запись убрали или ссылка устарела.' :
  'Что-то пошло не так при загрузке. Попробуй вернуться в каталог.'));

useSeoMeta({
  title: heading,
});

function goHome() {
  clearError({ redirect: '/' });
}
</script>

<template>
  <UApp>
    <div class="grid min-h-dvh place-items-center px-6 py-16 text-center">
      <div class="max-w-xl">
        <AppLogo class="mx-auto size-10 text-primary" />

        <p class="mt-8 font-mono text-sm tracking-[0.3em] text-primary">
          {{ error.statusCode }}
        </p>

        <h1 class="mt-3 font-display text-5xl font-medium uppercase leading-none tracking-wide text-highlighted sm:text-7xl">
          {{ heading }}
        </h1>

        <p class="mt-5 text-muted">
          {{ text }}
        </p>

        <UButton
          color="neutral"
          variant="subtle"
          size="lg"
          icon="i-lucide-arrow-left"
          class="mt-8"
          @click="goHome"
        >
          В каталог
        </UButton>
      </div>
    </div>
  </UApp>
</template>
