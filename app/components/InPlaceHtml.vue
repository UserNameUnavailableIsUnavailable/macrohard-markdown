<script lang="ts">
import { defineComponent, h, Fragment, onUpdated, onMounted } from 'vue';

export default defineComponent({
  name: 'InPlaceHtml',
  props: {
    html: {
      type: String,
      required: true
    }
  },
  emits: ["loaded"],
  setup(props, { emit }) {
    onMounted(() => {
      emit("loaded");
    });
    onUpdated(() => {
      emit("loaded");
    });
    return () => {
      // 1. Parse the HTML string into a temporary container
      const container = document.createElement('div');
      container.innerHTML = props.html;
      // 2. Convert each child into a VNode (text or element)
      const children = Array.from(container.childNodes).map(n => {
        const node = n as HTMLElement;
        if (node.nodeType === Node.TEXT_NODE) {
          return node.textContent;
        }
        const attrs: Record<string, string> = {};
        for (const attr of node.attributes) {
          attrs[attr.name] = attr.value;
        }
        return h(
          node.tagName.toLowerCase(),
          { innerHTML: node.innerHTML, ...attrs },
        )
      })

      // 3. Return a Fragment of those VNodes
      return h(Fragment, null, children)
    }
  }
})
</script>
