<script setup lang="ts">
import ThemeImage from "./theme-image.vue";
const activeTab = ref("Projetos");
const tabs = ["Projetos", "Eventos", "Cursos", "Campanhas"];
</script>

<template>
  <section
    id="inicio"
    class="relative isolate overflow-hidden px-6 pb-20 pt-20 md:pb-28 md:pt-28"
  >
    <div class="mx-auto max-w-7xl text-center">
      <h1
        class="mx-auto max-w-4xl text-4xl font-extrabold leading-[1.12] tracking-tight text-slate-900 sm:text-5xl md:text-6xl lg:text-7xl dark:text-white"
      >
        Seus projetos merecem a
        <span class="text-violet-600 dark:text-violet-500">
          melhor gestão.
        </span>
      </h1>

      <p
        class="mx-auto mt-7 max-w-2xl text-base leading-relaxed text-slate-500 sm:text-lg dark:text-slate-400"
      >
        Planeje, organize e acompanhe seus projetos em um só lugar. Tenha mais
        controle sobre suas tarefas e leve sua equipe a resultados melhores.
      </p>

      <div class="mt-9 flex flex-wrap items-center justify-center gap-3">
        <UButton
          to="/cadastro"
          size="xl"
          class="rounded-xl bg-violet-600 px-7 font-semibold text-slate-100 shadow-lg transition hover:bg-violet-700"
        >
          Começar gratuitamente
          <UIcon name="i-heroicons-arrow-right" class="ml-2" />
        </UButton>

        <UButton
          to="/login"
          size="xl"
          variant="outline"
          color="neutral"
          class="rounded-xl px-7 font-semibold"
        >
          Já tenho uma conta
        </UButton>
      </div>

      <p class="mt-5 text-xs text-slate-400 dark:text-slate-500">
        <UIcon
          name="i-heroicons-check-badge"
          class="mr-1 inline text-emerald-500"
        />
        Gratuito para começar. Sem mensalidades.
      </p>

      <!-- Dashboard -->
      <div class="relative mx-auto mt-16 max-w-6xl">
        <div class="absolute -inset-4 -z-10 rounded-4xl" />

        <div
          class="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl shadow-slate-900/10 dark:border-white/10 dark:bg-slate-950 dark:shadow-black/30"
        >
          <div
            class="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-white/5 sm:px-6"
          >
            <div class="flex items-center gap-2">
              <span class="h-2.5 w-2.5 rounded-full bg-violet-400" />
              <span class="h-2.5 w-2.5 rounded-full bg-rose-400" />
              <span class="h-2.5 w-2.5 rounded-full bg-orange-400" />
            </div>

            <span class="text-xs font-medium text-slate-400">
              Civitas · Painel de gestão
            </span>

            <UIcon name="i-lucide-maximize-2" class="text-transparent" />
          </div>

          <ThemeImage
            light="/inicio-admV2-light.png"
            dark="/inicio-admV2-dark.png"
            alt="Dashboard do CiViTas"
          />
        </div>

        <p class="mt-5 text-center text-xs text-slate-400">
          Uma visão completa para acompanhar seus projetos e resultados.
        </p>
      </div>
    </div>
  </section>
</template>
