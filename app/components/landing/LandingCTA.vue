<template>
  <section class="px-6 pb-24">
    <div
      class="relative mx-auto max-w-6xl overflow-hidden rounded-3xl bg-slate-50 px-6 py-16 text-center dark:bg-slate-950 sm:px-12 md:py-20"
    >
      <div class="relative z-10">
        <span
          class="inline-flex items-center gap-2 rounded-full border border-violet-400 bg-slate-50 px-4 py-2 text-xs font-semibold text-violet-600 dark:border-white/10 dark:bg-white/5 dark:text-violet-400"
        >
          Sua próxima etapa começa aqui
        </span>

        <h2
          class="mx-auto mt-6 max-w-2xl text-3xl font-extrabold tracking-tight text-slate-800 dark:text-slate-200 sm:text-4xl md:text-5xl"
        >
          Organize melhor.
          <span class="text-violet-700 dark:text-violet-500">
            Conquiste mais.
          </span>
        </h2>

        <p
          class="mx-auto mt-5 max-w-xl leading-relaxed text-slate-400 dark:text-slate-500"
        >
          Dê o próximo passo na gestão dos seus projetos. Comece a utilizar o
          Civitas e descubra uma maneira mais simples de trabalhar.
        </p>

        <UButton
          to="/cadastro"
          size="xl"
          class="mt-9 rounded-xl bg-violet-600 px-8 font-bold transition hover:bg-violet-700"
        >
          Começar gratuitamente
          <UIcon name="i-lucide-arrow-right" class="ml-2" />
        </UButton>
      </div>
    </div>
  </section>
</template>
