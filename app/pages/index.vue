<script setup lang="ts">
definePageMeta({ layout: "blank" });

const isScrolled = ref(false);

const handleScroll = () => {
  isScrolled.value = window.scrollY > 0;
};

onMounted(() => {
  window.addEventListener("scroll", handleScroll);
});

onUnmounted(() => {
  window.removeEventListener("scroll", handleScroll);
});

// Tema
const colorMode = useColorMode();

function toggleTheme() {
  colorMode.preference = colorMode.value === "dark" ? "light" : "dark";
}

// Navegação
const activeTab = ref("Projetos");
const tabs = ["Projetos", "Eventos", "Cursos", "Campanhas"];

// Benefícios
const features = [
  {
    icon: "i-heroicons-currency-dollar",
    color: "text-violet-600 dark:text-violet-400",
    bg: "bg-violet-100 dark:bg-violet-500/10",
    label: "Use tudo sem pagar nada",
    description: "Todos os recursos disponíveis gratuitamente.",
  },
  {
    icon: "i-heroicons-rectangle-group",
    color: "text-blue-600 dark:text-blue-400",
    bg: "bg-blue-100 dark:bg-blue-500/10",
    label: "Organize seus projetos",
    description: "Tenha uma visão clara de cada etapa.",
  },
  {
    icon: "i-heroicons-bolt",
    color: "text-amber-600 dark:text-amber-400",
    bg: "bg-amber-100 dark:bg-amber-500/10",
    label: "Mais produtividade",
    description: "Uma experiência simples e eficiente.",
  },
  {
    icon: "i-heroicons-check-badge",
    color: "text-emerald-600 dark:text-emerald-400",
    bg: "bg-emerald-100 dark:bg-emerald-500/10",
    label: "Controle suas tarefas",
    description: "Acompanhe atividades e resultados.",
  },
];

// Vantagens
const perks = [
  "Acesso completo a todas as funcionalidades",
  "Clareza e organização em cada etapa",
  "Ideal para equipes e projetos",
  "Sem mensalidades ou custos adicionais",
];

// Gamificação
const gamification = [
  {
    icon: "i-heroicons-star",
    color: "text-amber-500",
    bg: "bg-amber-500/10",
    title: "Estrelas",
    desc: "Reconheça o desempenho e incentive a participação da equipe.",
  },
  {
    icon: "i-heroicons-puzzle-piece",
    color: "text-violet-500",
    bg: "bg-violet-500/10",
    title: "Metas",
    desc: "Defina objetivos e acompanhe a evolução dos resultados.",
  },
  {
    icon: "i-heroicons-trophy",
    color: "text-orange-500",
    bg: "bg-orange-500/10",
    title: "Rankings",
    desc: "Estimule uma competitividade saudável entre colaboradores.",
  },
  {
    icon: "i-heroicons-gift",
    color: "text-pink-500",
    bg: "bg-pink-500/10",
    title: "Recompensas",
    desc: "Valorize conquistas individuais e coletivas.",
  },
];

// Links do rodapé
const footerLinks = [
  {
    title: "Plataforma",
    links: [
      { label: "Projetos", href: "#recursos" },
      { label: "Dashboards", href: "#dashboards" },
      { label: "Gamificação", href: "#gamificacao" },
    ],
  },
  {
    title: "Comece agora",
    links: [
      { label: "Entrar", href: "/login" },
      { label: "Criar conta", href: "/cadastro" },
    ],
  },
  {
    title: "Civitas",
    links: [
      { label: "Nossa plataforma", href: "#inicio" },
      { label: "Benefícios", href: "#beneficios" },
      { label: "Funcionalidades", href: "#recursos" },
    ],
  },
];
</script>

<template>
  <div
    class="min-h-screen overflow-x-hidden bg-slate-100 font-sans text-slate-800 transition-colors duration-300 dark:bg-slate-900 dark:text-slate-100"
  >
    <!-- NAVBAR -->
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

        <!-- Ações -->
        <div class="flex shrink-0 items-center gap-2 sm:gap-3">
          <UButton
            variant="ghost"
            color="neutral"
            :icon="
              colorMode.value === 'dark'
                ? 'i-heroicons-sun'
                : 'i-heroicons-moon'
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

    <!-- HERO -->
    <section
      id="inicio"
      class="relative isolate overflow-hidden px-6 pb-20 pt-20 md:pb-28 md:pt-28"
    >
      <div class="mx-auto max-w-7xl text-center">
        <!-- Título -->
        <h1
          class="mx-auto max-w-4xl text-4xl font-extrabold leading-[1.12] tracking-tight text-slate-900 sm:text-5xl md:text-6xl lg:text-7xl dark:text-white"
        >
          Seus projetos merecem a
          <span class="text-violet-700 dark:text-violet-500">
            melhor gestão.
          </span>
        </h1>

        <!-- Descrição -->
        <p
          class="mx-auto mt-7 max-w-2xl text-base leading-relaxed text-slate-500 sm:text-lg dark:text-slate-400"
        >
          Planeje, organize e acompanhe seus projetos em um só lugar. Tenha mais
          controle sobre suas tarefas e leve sua equipe a resultados melhores.
        </p>

        <!-- Botões -->
        <div class="mt-9 flex flex-wrap items-center justify-center gap-3">
          <UButton
            to="/cadastro"
            size="xl"
            class="rounded-xl bg-violet-600 px-7 font-semibold text-slate-100 shadow-lg transition  hover:bg-violet-700"
          >
            Começar gratuitamente
            <UIcon name="i-heroicons-arrow-right" class="ml-2" />
          </UButton>

          <UButton
            to="/login"
            size="xl"
            variant="outline"
            color="neutral"
            class="!rounded-xl !px-7 !font-semibold"
          >
            Já tenho uma conta
          </UButton>
        </div>

        <p class="mt-5 text-xs text-slate-400 dark:text-slate-500">
          <UIcon
            name="i-heroicons-check-circle"
            class="mr-1 inline text-emerald-500"
          />
          Gratuito para começar. Sem mensalidades.
        </p>

        <!-- DASHBOARD PRINCIPAL -->
        <div class="relative mx-auto mt-16 max-w-6xl">
          <!-- Glow -->
          <div
            class="absolute -inset-4 -z-10 rounded-[2rem]"
          />

          <div
            class="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl shadow-slate-900/10 dark:border-white/10 dark:bg-slate-950 dark:shadow-black/30"
          >
            <!-- Barra superior da imagem -->
            <div
              class="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-white/5 sm:px-6"
            >
              <div class="flex items-center gap-2">
                <span class="h-2.5 w-2.5 rounded-full bg-red-400" />
                <span class="h-2.5 w-2.5 rounded-full bg-amber-400" />
                <span class="h-2.5 w-2.5 rounded-full bg-emerald-400" />
              </div>

              <span class="text-xs font-medium text-slate-400">
                Civitas · Painel de gestão
              </span>

              <UIcon name="i-lucide-maximize-2" class="text-transparent" />
            </div>

            <img
              src="/inicio-adm.png"
              alt="Painel administrativo da plataforma Civitas"
              class="block h-auto w-full object-cover"
            />
          </div>

          <!-- Legenda -->
          <p class="mt-5 text-center text-xs text-slate-400">
            Uma visão completa para acompanhar seus projetos e resultados.
          </p>
        </div>
      </div>
    </section>

    <!-- BENEFÍCIOS / GRATUITO -->
    <section
      id="beneficios"
      class="border-y border-slate-100 bg-slate-50/80 px-6 py-20 dark:border-white/5 dark:bg-white/[0.02] md:py-24"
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
            Uma plataforma completa, acessível e pensada para simplificar a
            gestão de projetos e equipes. Todos os recursos disponíveis
            gratuitamente.
          </p>
        </div>

        <!-- Cards de vantagens -->
        <div class="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div
            v-for="(feat, index) in features"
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

    <!-- RECURSOS -->
    <section id="recursos" class="px-6 py-24 md:py-28">
      <div
        class="mx-auto grid max-w-6xl items-center gap-14 md:grid-cols-2 md:gap-20"
      >
        <!-- Texto -->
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

          <!-- Lista -->
          <ul class="mt-8 space-y-4">
            <li
              v-for="perk in perks"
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

        <!-- Cards -->
        <div class="relative">
          <div
            class="absolute -inset-5 -z-10 rounded-3xl bg-violet-500/[0.06] blur-2xl"
          />

          <div class="grid gap-4 sm:grid-cols-2">
            <div
              v-for="(feat, index) in features"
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

    <!-- DASHBOARDS -->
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
            class="absolute -inset-5 -z-10 rounded-3xl bg-gradient-to-tr from-violet-500/10 to-indigo-500/10 blur-2xl"
          />

          <div
            class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-white/10 dark:bg-slate-800"
          >
            <img
              src="/inicio-adm.png"
              alt="Dashboard interativo da Civitas"
              class="h-auto w-full object-cover"
            />
          </div>

          <div
            class="absolute -bottom-5 -right-3 hidden items-center gap-3 rounded-xl border border-slate-200 bg-slate-100 p-4 shadow-xl dark:border-white/10 dark:bg-slate-800 sm:flex"
          >
            <div
              class="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400"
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
            class="text-xs font-bold uppercase tracking-[0.2em] text-violet-600 dark:text-violet-400"
          >
            Acompanhe seus resultados
          </span>

          <h2
            class="mt-5 text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-4xl dark:text-white"
          >
            Seus dados de forma
            <span class="text-violet-600 dark:text-violet-400">
              clara e inteligente.
            </span>
          </h2>

          <p class="mt-5 leading-relaxed text-slate-500 dark:text-slate-400">
            Transforme informações em decisões. Com dashboards interativos, você
            acompanha o desempenho das equipes, visualiza tarefas e entende
            melhor o andamento dos projetos.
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

    <!-- GAMIFICAÇÃO -->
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
              Incentive a participação, reconheça conquistas e estimule sua
              equipe a evoluir constantemente.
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
              v-for="g in gamification"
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

    <!-- CTA FINAL -->
    <section class="px-6 pb-24">
      <div
        class="relative mx-auto max-w-6xl overflow-hidden rounded-3xl bg-slate-50 dark:bg-slate-950 px-6 py-16 text-center sm:px-12 md:py-20"
      >

        <div class="relative z-10">
          <span
            class="inline-flex items-center gap-2 rounded-full border border-violet-400 bg-slate-50 dark:border-white/10 dark:bg-white/5 px-4 py-2 text-xs font-semibold text-violet-600 dark:text-violet-400"
          >
            Sua próxima etapa começa aqui
          </span>

          <h2
            class="mx-auto mt-6 max-w-2xl text-3xl font-extrabold tracking-tight text-slate-800 dark:text-slate-200 sm:text-4xl md:text-5xl"
          >
            Organize melhor.
            <span class="text-violet-700 dark:text-violet-500"> Conquiste mais. </span>
          </h2>

          <p class="mx-auto mt-5 max-w-xl leading-relaxed text-slate-400 dark:text-slate-500">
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

    <!-- FOOTER -->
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
              />
            </a>

            <p
              class="mt-5 max-w-xs text-sm leading-relaxed text-slate-500 dark:text-slate-400"
            >
              Organize projetos com clareza, conecte equipes e alcance melhores
              resultados em uma plataforma simples e gratuita.
            </p>

            <div class="mt-6 flex items-center gap-3">
              <a
                href="#inicio"
                aria-label="Facebook"
                class="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-violet-300 hover:text-violet-600 dark:border-white/10 dark:text-slate-400 dark:hover:text-violet-400"
              >
                <UIcon name="i-lucide-facebook" class="text-lg" />
              </a>

              <a
                href="#inicio"
                aria-label="Instagram"
                class="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-violet-300 hover:text-violet-600 dark:border-white/10 dark:text-slate-400 dark:hover:text-violet-400"
              >
                <UIcon name="i-lucide-instagram" class="text-lg" />
              </a>

              <a
                href="#inicio"
                aria-label="Twitter"
                class="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-violet-300 hover:text-violet-600 dark:border-white/10 dark:text-slate-400 dark:hover:text-violet-400"
              >
                <UIcon name="i-lucide-twitter" class="text-lg" />
              </a>

              <a
                href="#inicio"
                aria-label="YouTube"
                class="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-violet-300 hover:text-violet-600 dark:border-white/10 dark:text-slate-400 dark:hover:text-violet-400"
              >
                <UIcon name="i-lucide-youtube" class="text-lg" />
              </a>
            </div>
          </div>

          <!-- Links -->
          <div v-for="section in footerLinks" :key="section.title">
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

        <!-- Divisor -->
        <div class="my-10 border-t border-slate-200 dark:border-white/10" />

        <!-- Rodapé inferior -->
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
  </div>
</template>
