
<script lang="ts" setup>
import { watch, nextTick } from 'vue';

const props = defineProps<{
  run: boolean;
  cdnRoot: string;
}>();

declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    MathJax: any;
  }
}

watch(() => props.run, (newVal) => {
  if (newVal) {
    nextTick(() => {
      if (typeof window.MathJax?.typesetPromise === 'function') {
        window.MathJax.typesetPromise().catch((err: Error) => console.error("MathJax typeset error:", err));
      } else {
        // Fallback for initial load
        const interval = setInterval(() => {
          if (typeof window.MathJax?.typesetPromise === 'function') {
            window.MathJax.typesetPromise().catch((err: Error) => console.error("MathJax typeset error:", err));
            clearInterval(interval);
          }
        }, 100);
        setTimeout(() => clearInterval(interval), 5000);
      }
    });
  }
});
</script>
