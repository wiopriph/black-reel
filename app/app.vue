<script setup lang="ts">
const title = 'Black Reel';
const description = 'You didn’t see it here.';

useHead({
  link: [
    { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
    { rel: 'icon', sizes: '32x32', href: '/favicon.ico' },
  ],
  htmlAttrs: {
    lang: 'ru',
  },
});

useSeoMeta({
  title,
  description,
  ogTitle: title,
  ogDescription: description,
});
</script>

<template>
  <UApp>
    <div class="flex min-h-dvh flex-col">
      <header class="sticky top-0 z-40 border-b border-default bg-default/80 backdrop-blur-md">
        <UContainer class="flex h-14 max-w-[1400px] items-center justify-between gap-6">
          <NuxtLink
            to="/"
            class="-ms-1 flex items-center gap-2.5 rounded-md p-1 outline-primary/60 focus-visible:outline-2"
          >
            <AppLogo class="size-6 shrink-0 text-primary" />

            <span class="font-display text-lg font-medium uppercase leading-none tracking-[0.2em] text-default">
              Black Reel
            </span>
          </NuxtLink>

          <p class="hidden font-mono text-[11px] uppercase tracking-[0.22em] text-dimmed sm:block">
            {{ description }}
          </p>
        </UContainer>
      </header>

      <main class="flex-1">
        <NuxtPage />
      </main>

      <footer class="border-t border-default">
        <UContainer class="flex max-w-[1400px] items-center justify-between gap-4 py-6 font-mono text-[11px] uppercase tracking-[0.2em] text-dimmed">
          <span>Black Reel</span>

          <span>Private screening</span>
        </UContainer>
      </footer>
    </div>
  </UApp>
</template>
