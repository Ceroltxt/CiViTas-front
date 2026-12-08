<script setup lang="ts">
const highContrast = useCookie<boolean>("civitas-high-contrast", {
  default: () => false,
  path: "/",
  maxAge: 60 * 60 * 24 * 365,
  sameSite: "lax",
});

const underlineText = useCookie<boolean>("civitas-underline-text", {
  default: () => false,
  path: "/",
  maxAge: 60 * 60 * 24 * 365,
  sameSite: "lax",
});

const highlightBorders = useCookie<boolean>("civitas-highlight-borders", {
  default: () => false,
  path: "/",
  maxAge: 60 * 60 * 24 * 365,
  sameSite: "lax",
});

provide("civitas-underline-text", underlineText);
provide("civitas-highlight-borders", highlightBorders);

useHead({
  htmlAttrs: {
    class: computed(() => [
      highContrast.value ? "high-contrast" : "",
      underlineText.value ? "underline-text" : "",
      highlightBorders.value ? "highlight-borders" : "",
    ].filter(Boolean).join(" ")),
  },
});

provide("civitas-high-contrast", highContrast);
</script>

<template>
  <UApp>
    <NuxtRouteAnnouncer />
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
