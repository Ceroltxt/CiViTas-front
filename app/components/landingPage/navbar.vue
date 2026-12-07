<script setup lang="ts">
import { ref } from "vue";
import { useColorMode } from "~/composables/useColorMode";

const colorMode = useColorMode();
</script>

<template>
        <!-- NAVBAR -->
    <header
      class="sticky top-0 z-50 border-b border-slate-200/70
      bg-white/85 backdrop-blur-xl
      dark:border-white/5 dark:bg-[#101019]/85"
    >
      <nav
        class="mx-auto flex max-w-7xl items-center
        justify-between gap-4 px-6 py-4"
      >
        <!-- Logo -->
        <a href="#inicio" class="flex shrink-0 items-center gap-2">
          <img
            src="/civitas-logo-transparent.png"
            alt="Civitas"
            class="h-8 w-auto"
          />
        </a>

        <!-- Links centrais -->
        <div
          class="hidden items-center gap-8 text-sm font-medium
          text-slate-500 md:flex dark:text-slate-400"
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

        <!-- Ações -->
        <div class="flex shrink-0 items-center gap-2 sm:gap-3">
          <UButton
            variant="ghost"
            color="neutral"
            :icon="colorMode.value === 'dark'
              ? 'i-lucide-sun'
              : 'i-lucide-moon'"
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
            color="primary"
            size="md"
            class="!bg-violet-600 hover:!bg-violet-700
            !text-white !rounded-xl !px-4"
          >
            Começar grátis
            <UIcon name="i-lucide-arrow-up-right" class="ml-1" />
          </UButton>
        </div>
      </nav>
    </header>
</template>