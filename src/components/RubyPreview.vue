<template>
  <table>
    <tr>
      <th v-for="pair in pairs" :key="pair.base + '-title'">
        {{ pair.title }}
      </th>
    </tr>
    <tr>
      <th v-for="pair in pairs" :key="pair.base + '-base'">
        {{ pair.base }}
      </th>
    </tr>
  </table>
</template>

<script lang="ts" setup>
const props = defineProps<{
  pairs: { title: string; base: string }[];
}>();


</script>
