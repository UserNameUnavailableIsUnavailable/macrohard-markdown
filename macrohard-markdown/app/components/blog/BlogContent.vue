<!-- 文章内容 -->
<template>
  <div class="menu-bar">
    <i>
      <FontAwesomeIcon :icon="faBars" />
    </i>
  </div>
  <div v-html="props.html"></div>
</template>

<script lang="ts" setup>
import { faBars } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome';

const props = defineProps<{
  html: string,
}>();
</script>

<style>
.menu-bar {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 50px;
  background-color: var(--background-color);
  display: flex;
  align-items: center;
  padding: 0 1em;
  z-index: 1000;
  gap: 1em;
}
</style>
