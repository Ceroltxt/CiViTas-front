<script setup lang="ts">
import ThemeImage from "./theme-image.vue";
</script>

<template>
  <section
    id="dashboards"
    class="overflow-hidden border-y border-slate-100 bg-slate-50/80 px-6 py-24 dark:border-slate-500/5 dark:bg-slate-800/20 md:py-28"
  >
    <div
      class="mx-auto grid max-w-6xl items-center gap-14 md:grid-cols-2 md:gap-20"
    >
      <!-- Imagem -->
      <div class="relative order-2 md:order-1">
        <div
          class="absolute -inset-5 -z-10 rounded-3xl bg-linear-to-tr from-violet-500/10 to-indigo-500/10 blur-2xl"
        />

        <div
          class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-white/10 dark:bg-slate-800"
        >
          <ThemeImage
            light="/inicio-admV2-light.png"
            dark="/inicio-admV2-dark.png"
            alt="Dashboard do CiViTas"
          />
        </div>

        <div
          class="absolute -bottom-5 -right-3 hidden items-center gap-3 rounded-xl border border-slate-200 bg-slate-100 p-4 shadow-xl dark:border-white/10 dark:bg-slate-800 sm:flex"
        >
          <div
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400"
          >
            <UIcon name="i-heroicons-chart-bar" class="text-xl" />
          </div>

          <div>
            <p class="text-xs font-bold text-slate-800 dark:text-slate-100">
              Visão estratégica
            </p>
            <p class="text-[10px] text-slate-400">
              Dados organizados em um só lugar
            </p>
          </div>
        </div>
      </div>

      <!-- Texto -->
      <div class="order-1 md:order-2">
        <span
          class="text-xs font-bold uppercase tracking-[0.2em] text-violet-500 dark:text-violet-300"
        >
          Acompanhe seus resultados
        </span>

        <h2
          class="mt-5 text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-4xl dark:text-white"
        >
          Seus dados de forma
          <span class="text-violet-500 dark:text-violet-300">
            clara e inteligente.
          </span>
        </h2>

        <p class="mt-5 leading-relaxed text-slate-500 dark:text-slate-400">
          Transforme informações em decisões. Com dashboards interativos, você
          acompanha o desempenho das equipes, visualiza tarefas e entende melhor
          o andamento dos projetos.
        </p>

        <div class="mt-8 space-y-3">
          <div
            class="flex items-center gap-4 rounded-xl border border-slate-200 bg-slate-100 p-4 dark:border-white/[0.07] dark:bg-slate-800"
          >
            <div
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400"
            >
              <UIcon name="i-heroicons-bolt" class="text-xl" />
            </div>

            <div>
              <h3 class="text-sm font-bold text-slate-800 dark:text-white">
                Informações rápidas
              </h3>
              <p class="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Visualize dados importantes com facilidade.
              </p>
            </div>
          </div>

          <div
            class="flex items-center gap-4 rounded-xl border border-slate-200 bg-slate-100 p-4 dark:border-white/[0.07] dark:bg-slate-800"
          >
            <div
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400"
            >
              <UIcon name="i-heroicons-rectangle-group" class="text-xl" />
            </div>

            <div>
              <h3 class="text-sm font-bold text-slate-800 dark:text-white">
                Gestão centralizada
              </h3>
              <p class="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Tenha uma visão geral da sua organização.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
