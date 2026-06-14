<template>
  <Teleport v-if="teleportTarget" :to="teleportTarget" defer>
    <slot />
  </Teleport>
  <component v-else :is="tagName" v-bind="htmlAttrs">
    <slot />
  </component>
</template>

<script lang="ts" setup>
const props = withDefaults(defineProps<{
  attrs?: Record<string, string>;
}>(), {
  attrs: () => ({})
});

const fallbackTag = 'div';

const tagName = computed(() => {
  return props.attrs?.is || props.attrs?.['data-is'] || fallbackTag;
});

const teleportTarget = computed(() => {
  const targetId = props.attrs?.teleport?.trim();
  return targetId ? `#${targetId}` : null;
});

const htmlAttrs = computed(() => {
  const attrs: Record<string, string> = {};
  for (const [name, value] of Object.entries(props.attrs ?? {})) {
    if (name === 'is' || name === 'data-is' || name === 'teleport' || name === 'teleport-to' || name === 'data-teleport-to') {
      continue;
    }
    attrs[name] = value;
  }
  return attrs;
});
</script>
