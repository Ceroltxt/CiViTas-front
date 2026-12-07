<script setup lang="ts">
const isScrolled = ref(false);
const colorMode = useColorMode();

const handleScroll = () => {
  isScrolled.value = window.scrollY > 0;
};

function toggleTheme() {
  colorMode.preference = colorMode.value === "dark" ? "light" : "dark";
}

onMounted(() => {
  window.addEventListener("scroll", handleScroll, { passive: true });
});

onUnmounted(() => {
  window.removeEventListener("scroll", handleScroll);
});
</script>

<template>
  <header
    class="top-0 z-50 border-b border-slate-200/70 bg-slate-100/85 backdrop-blur-xl dark:border-slate-500/5 dark:bg-slate-900/75 fixed border-none left-0 w-full justify-center transition-all duration-300"
    :class="
      isScrolled
        ? 'bg-slate-100/70 dark:bg-slate-800/70 backdrop-blur-md shadow-md'
        : 'bg-transparent shadow-none backdrop-blur-none'
    "
  >
    <nav
      class="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-4"
    >
      <a href="#inicio" class="flex shrink-0 items-center gap-2">
        <img
          src="/civitas-logo-transparent.png"
          alt="Civitas"
          class="h-8 w-auto"
        >
      </a>

      <div
        class="hidden items-center gap-8 text-sm font-medium text-slate-500 md:flex dark:text-slate-400"
      >
        <a
          href="#recursos"
          class="transition hover:text-violet-600 dark:hover:text-violet-400"
        >
          Recursos
        </a>

        <a
          href="#dashboards"
          class="transition hover:text-violet-600 dark:hover:text-violet-400"
        >
          Plataforma
        </a>

        <a
          href="#gamificacao"
          class="transition hover:text-violet-600 dark:hover:text-violet-400"
        >
          Gamificação
        </a>
      </div>

      <div class="flex shrink-0 items-center gap-2 sm:gap-3">
        <UButton
          variant="ghost"
          color="neutral"
          :icon="
            colorMode.value === 'dark' ? 'i-heroicons-sun' : 'i-heroicons-moon'
          "
          square
          size="md"
          aria-label="Alternar tema"
          @click="toggleTheme"
        />

        <UButton
          to="/login"
          variant="ghost"
          color="neutral"
          size="md"
          class="hidden sm:inline-flex"
        >
          Entrar
        </UButton>

        <UButton
          to="/cadastro"
          size="md"
          class="text-slate-100 dark:text-slate-900 hover:bg-violet-700 transition-colors rounded-xl px-4! bg-violet-600 dark:bg-violet-500 font-semibold"
        >
          Começar grátis
          <UIcon name="i-lucide-arrow-up-right" class="ml-1" />
        </UButton>
      </div>
    </nav>
  </header>
</template>
