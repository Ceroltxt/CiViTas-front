<script setup lang="ts">
import { landingFooterLinks } from "~/data/landing";
</script>

<template>
  <footer
    class="border-t border-slate-200 bg-slate-50 px-6 pb-8 pt-16 dark:border-white/5 dark:bg-[#0D0D15]"
  >
    <div class="mx-auto max-w-6xl">
      <div class="grid grid-cols-2 gap-10 md:grid-cols-5 md:gap-8">
        <!-- Marca -->
        <div class="col-span-2 md:col-span-2">
          <a href="#inicio" class="inline-flex">
            <img
              src="/civitas-logo-transparent.png"
              alt="Civitas"
              class="h-9 w-auto dark:brightness-0 dark:invert"
            >
          </a>

          <p
            class="mt-5 max-w-xs text-sm leading-relaxed text-slate-500 dark:text-slate-400"
          >
            Organize projetos com clareza, conecte equipes e alcance melhores
            resultados em uma plataforma simples e gratuita.
          </p>

          <div class="mt-6 flex items-center gap-3">
            <a
              v-for="social in [
                { name: 'facebook', label: 'Facebook' },
                { name: 'instagram', label: 'Instagram' },
                { name: 'twitter', label: 'Twitter' },
                { name: 'youtube', label: 'YouTube' },
              ]"
              :key="social.name"
              href="#inicio"
              :aria-label="social.label"
              class="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-violet-300 hover:text-violet-600 dark:border-white/10 dark:text-slate-400 dark:hover:text-violet-400"
            >
              <UIcon :name="`i-lucide-${social.name}`" class="text-lg" />
            </a>
          </div>
        </div>

        <!-- Links -->
        <div v-for="section in landingFooterLinks" :key="section.title">
          <h3 class="mb-5 text-sm font-bold text-slate-900 dark:text-white">
            {{ section.title }}
          </h3>

          <ul class="space-y-3">
            <li v-for="link in section.links" :key="link.label">
              <NuxtLink
                :to="link.href"
                class="text-sm text-slate-500 transition hover:text-violet-600 dark:text-slate-400 dark:hover:text-violet-400"
              >
                {{ link.label }}
              </NuxtLink>
            </li>
          </ul>
        </div>
      </div>

      <div class="my-10 border-t border-slate-200 dark:border-white/10" />

      <div
        class="flex flex-col items-center justify-between gap-5 text-center md:flex-row md:text-left"
      >
        <p class="text-xs text-slate-400">
          © {{ new Date().getFullYear() }} Civitas. Todos os direitos
          reservados.
        </p>

        <p class="max-w-2xl text-xs leading-relaxed text-slate-400">
          Ana Carolyne Ramos, Beatriz Ribeiro Milani, Cecília Costa Neves,
          Dimitri Brito Monteiro e Daniel Macena.
        </p>
      </div>
    </div>
  </footer>
</template>
