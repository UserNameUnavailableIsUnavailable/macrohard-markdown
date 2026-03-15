import CodeHighlighter from '@/scripts/markdown/CodeHighlighter';
import { watch } from 'vue';

export default function installCodeHighlighter(options: {
  runnable: Ref<boolean>;
  theme: Ref<string>;
  cdnRoot: string;
}) {
  const codeHighlighter = new CodeHighlighter({
    theme: options.theme.value,
    cdnRoot: `${options.cdnRoot}prismjs/`
  });
  watch(() => options.runnable.value, (runnable) => {
    if (!runnable) return;
      codeHighlighter.keep_compatibility_with_rmd();
      codeHighlighter.highlight_all();
  }, { immediate: true });

  watch(() => {
    if (!options.runnable.value) return null;
    return options.theme.value;
  }, newTheme => {
    if (!newTheme) return;
    codeHighlighter.setTheme(newTheme);
    codeHighlighter.highlight_all();
  }, { immediate: true });
}

