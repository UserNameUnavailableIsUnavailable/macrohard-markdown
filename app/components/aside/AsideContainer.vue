<template>
  <aside
    :class="asideClass"
  >
  <!-- 侧边栏内容 -->
    <slot></slot>
  </aside>
</template>

<script lang="ts" setup>
import { computed } from 'vue';
const props = defineProps<{
  type: "left" | "right"; // 侧边栏位置，左侧或右侧
}>();
const asideClass = computed(() => {
  return `aside-${props.type}`;
});
</script>

<style scoped lang="scss">
aside {
  text-align: left;
  overflow: visible;
  height: 100%;
}

.aside-left {
  padding: 1em;
}

.aside-right {
  padding: 1em;
}
</style>
