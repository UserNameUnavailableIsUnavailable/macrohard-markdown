<template>
  <aside
    v-show="visible"
    :class="asideClass"
    :style="{ width: width }"
  >
  <!-- 侧边栏内容 -->
    <slot></slot>
  </aside>
</template>

<script lang="ts" setup>
import { computed } from 'vue';
const props = defineProps<{
  type: "left" | "right"; // 侧边栏位置，左侧或右侧
  width: string; // 侧边栏宽度，CSS 尺寸值
  visible: boolean; // 是否显示侧边栏
}>();
const asideClass = computed(() => {
  return `aside-${props.type}`;
});
</script>

<style scoped lang="scss">
aside {
  overflow: auto;
  height: 100%;
}

.aside-left {
  float: left;
  padding: 1em;
}

.aside-right {
  float: right;
  padding: 1em;
}
</style>
