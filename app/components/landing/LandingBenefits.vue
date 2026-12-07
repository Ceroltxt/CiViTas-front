<script setup lang="ts">
import { landingFeatures } from "~/data/landing";
</script>

<template>
  <section
    id="beneficios"
    class="border-y border-slate-100 bg-slate-50/80 px-6 py-20 dark:border-white/5 dark:bg-white/2 md:py-24"
  >
    <div class="mx-auto max-w-5xl">
      <div class="mx-auto max-w-2xl text-center">
        <span
          class="text-xs font-bold uppercase tracking-[0.2em] text-violet-600 dark:text-violet-400"
        >
          Sem limitações desnecessárias
        </span>

        <h2
          class="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white"
        >
          Tudo o que você precisa.
          <span class="text-violet-600 dark:text-violet-400">
            Sem pagar nada.
          </span>
        </h2>

        <p class="mt-5 leading-relaxed text-slate-500 dark:text-slate-400">
          Uma plataforma completa, acessível e pensada para simplificar a gestão
          de projetos e equipes. Todos os recursos disponíveis gratuitamente.
        </p>
      </div>

      <div class="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div
          v-for="feat in landingFeatures"
          :key="feat.label"
          class="group rounded-2xl border border-slate-200/80 bg-white p-6 transition-all duration-300 dark:border-white/[0.07] dark:bg-slate-800 dark:hover:border-violet-500/30"
        >
          <div
            class="flex h-12 w-12 items-center justify-center rounded-xl"
            :class="feat.bg"
          >
            <UIcon :name="feat.icon" class="text-2xl" :class="feat.color" />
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
  </section>
</template>
