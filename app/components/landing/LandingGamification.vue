<script setup lang="ts">
import { landingGamification } from "~/data/landing";
</script>

<template>
  <section id="gamificacao" class="px-6 py-24 md:py-28">
    <div class="mx-auto max-w-6xl">
      <div class="grid items-center gap-14 md:grid-cols-2">
        <!-- Texto -->
        <div>
          <span
            class="text-xs font-bold uppercase tracking-[0.2em] text-violet-600 dark:text-violet-400"
          >
            Engajamento e motivação
          </span>

          <h2
            class="mt-5 text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-4xl dark:text-white"
          >
            Transforme resultados em
            <span class="text-violet-600 dark:text-violet-400">
              conquistas.
            </span>
          </h2>

          <p
            class="mt-5 max-w-lg leading-relaxed text-slate-500 dark:text-slate-400"
          >
            Crie um ambiente mais motivador com recursos de gamificação.
            Incentive a participação, reconheça conquistas e estimule sua equipe
            a evoluir constantemente.
          </p>

          <div class="mt-8 flex flex-wrap gap-3">
            <UButton
              to="/login"
              size="lg"
              class="rounded-xl bg-violet-600 px-6 font-semibold text-slate-100 hover:bg-violet-700"
            >
              Acessar plataforma
              <UIcon name="i-heroicons-arrow-right" class="ml-1" />
            </UButton>

            <UButton
              to="/cadastro"
              size="lg"
              variant="outline"
              color="neutral"
              class="rounded-xl px-6"
            >
              Criar minha conta
            </UButton>
          </div>
        </div>

        <!-- Cards -->
        <div class="grid grid-cols-2 gap-4">
          <div
            v-for="g in landingGamification"
            :key="g.title"
            class="group rounded-2xl border border-slate-200/80 bg-slate-100 p-5 transition-all duration-300 dark:border-white/[0.07] dark:bg-slate-800 dark:hover:border-violet-500/30 dark:hover:shadow-black/30"
          >
            <div
              class="flex h-12 w-12 items-center justify-center rounded-xl transition-transform duration-300"
              :class="g.bg"
            >
              <UIcon :name="g.icon" class="text-2xl" :class="g.color" />
            </div>

            <h3 class="mt-5 text-sm font-bold text-slate-800 dark:text-white">
              {{ g.title }}
            </h3>

            <p
              class="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400"
            >
              {{ g.desc }}
            </p>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
