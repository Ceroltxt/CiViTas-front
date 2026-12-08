
<script setup lang="ts">
const props = defineProps<{
  light: string
  dark: string
  alt: string
}>()

const colorMode = useColorMode()

const imageSrc = computed(() =>
  colorMode.value === 'dark' ? props.dark : props.light
)
</script>

<template>
  <img
    :src="imageSrc"
    :alt="alt"
    class="transition-opacity duration-300"
  />
</template>
