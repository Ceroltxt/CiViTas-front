
<script setup lang="ts">
definePageMeta({
  layout: "blank",
})
</script>

<template>
  <div
    class="min-h-screen overflow-x-hidden bg-slate-100
    font-sans text-slate-800 transition-colors duration-300
    dark:bg-slate-900 dark:text-slate-100 scroll-smooth"
  >
    <!-- Navbar -->
    <LandingNavbar />

    <!-- Apresentação -->
    <LandingHero />

    <!-- Benefícios -->
    <LandingBenefits />

    <!-- Recursos -->
    <LandingFeatures />

    <!-- Dashboards -->
    <LandingDashboard />

    <!-- Gamificação -->
    <LandingGamification />

    <!-- Chamada para ação -->
    <LandingCTA />

    <!-- Rodapé -->
    <LandingFooter />
  </div>
</template>
