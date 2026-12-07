<script setup lang="ts">
import { landingFeatures, landingPerks } from "~/data/landing";
</script>

<template>
  <section id="recursos" class="px-6 py-24 md:py-28">
    <div
      class="mx-auto grid max-w-6xl items-center gap-14 md:grid-cols-2 md:gap-20"
    >
      <div>
        <span
          class="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-violet-600 dark:text-violet-400"
        >
          <UIcon name="i-heroicons-rectangle-stack" class="text-base" />
          Organização simplificada
        </span>

        <h2
          class="mt-5 text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-4xl dark:text-white"
        >
          Menos complicação.
          <span class="text-violet-600 dark:text-violet-400">
            Mais organização.
          </span>
        </h2>

        <p class="mt-5 leading-relaxed text-slate-500 dark:text-slate-400">
          Centralize suas atividades e tenha uma visão clara de tudo o que
          acontece na sua equipe. Organize projetos, acompanhe tarefas e
          mantenha cada etapa sob controle.
        </p>

        <ul class="mt-8 space-y-4">
          <li
            v-for="perk in landingPerks"
            :key="perk"
            class="flex items-center gap-3 text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            <span
              class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400"
            >
              <UIcon name="i-heroicons-check" class="text-sm" />
            </span>
            {{ perk }}
          </li>
        </ul>

        <UButton
          to="/cadastro"
          variant="link"
          color="secondary"
          class="mt-8 px-0 font-semibold"
        >
          Conheça a plataforma
          <UIcon name="i-heroicons-arrow-right" class="ml-1" />
        </UButton>
      </div>

      <div class="relative">
        <div
          class="absolute -inset-5 -z-10 rounded-3xl bg-violet-500/6 blur-2xl"
        />

        <div class="grid gap-4 sm:grid-cols-2">
          <div
            v-for="(feat, index) in landingFeatures"
            :key="feat.label"
            class="rounded-2xl border border-slate-200/80 bg-slate-100 p-6 transition-all duration-300 dark:border-slate-500/[0.07] dark:bg-slate-800"
            :class="index % 2 === 1 ? 'sm:translate-y-8' : ''"
          >
            <div
              class="flex h-11 w-11 items-center justify-center rounded-xl"
              :class="feat.bg"
            >
              <UIcon :name="feat.icon" class="text-xl" :class="feat.color" />
            </div>

            <h3 class="mt-5 text-sm font-bold text-slate-800 dark:text-white">
              {{ feat.label }}
            </h3>

            <p
              class="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400"
            >
              {{ feat.description }}
            </p>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
