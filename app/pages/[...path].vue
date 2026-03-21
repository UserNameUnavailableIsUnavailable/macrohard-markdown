<template>
    <PageView v-if="metadata" :metadata="metadata" />
</template>

<script setup lang="ts">
import type { Metadata } from '@/assets/scripts/markdown/types';

const props = defineProps<{
  metadata: Metadata | null
}>();
</script>
