<template>
  <svg t="1764531241440" class="icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg"
    p-id="19518" :width="props.width ?? '1em'" :height="props.height ?? '1em'">
    <path
      d="M136 232v560h752V328H487.74l-125.171-96H136z m-40-72h291l125.171 96H928c17.673 0 32 14.327 32 32v544c0 17.673-14.327 32-32 32H96c-17.673 0-32-14.327-32-32V192c0-17.673 14.327-32 32-32z m315 313h322c8.837 0 16 7.163 16 16v218a8 8 0 0 1-8 8h-48a8 8 0 0 1-8-8V537H411v59.99c0 4.423-3.561 8.01-7.954 8.01-1.74 0-3.43-0.574-4.815-1.635l-120.092-91.989c-3.496-2.678-4.175-7.704-1.516-11.225a7.983 7.983 0 0 1 1.516-1.527l120.092-91.989a7.917 7.917 0 0 1 11.146 1.527 8.048 8.048 0 0 1 1.623 4.85V473z"
      :fill="props.fill ?? defaultColor" p-id="19519">
    </path>
  </svg>
</template>

<script lang="ts" setup>
const props = defineProps<{
  width?: string;
  height?: string;
  fill?: string;
}>();

// get root's color as default fill
const defaultColor = getComputedStyle(document.documentElement).getPropertyValue('color').trim();
console.log('FolderBack defaultColor:', defaultColor);
</script>
