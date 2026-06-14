<template>
    <ruby ref="rubyEl" v-bind="attrs">
        <template v-for="(item, index) in items" :key="index">
            {{ item.base }}<rt>{{ item.reading }}</rt>
        </template>
    </ruby>
    <Teleport to="body" defer>
        <div ref="previewHostEl" class="ruby-preview-host" aria-hidden="true">
            <div ref="previewContentEl" class="ruby-preview-content">
                <table class="ruby-preview-table">
                    <tbody>
                        <tr>
                            <td v-for="(item, index) in items" :key="`rt-${index}`">{{ item.reading }}</td>
                            <td class="ruby-preview-copy-cell">
                                <button type="button" class="ruby-preview-copy-button" data-copy-kind="readings">
                                    <UIcon v-show="!copiedReadings" name="mdi:clipboard" />
                                    <UIcon v-show="copiedReadings" name="mdi:clipboard-check" />
                                </button>
                            </td>
                        </tr>
                        <tr>
                            <td v-for="(item, index) in items" :key="`rb-${index}`">{{ item.base }}</td>
                            <td class="ruby-preview-copy-cell">
                                <button type="button" class="ruby-preview-copy-button" data-copy-kind="bases">
                                    <UIcon v-show="!copiedBases" name="mdi:clipboard" />
                                    <UIcon v-show="copiedBases" name="mdi:clipboard-check" />
                                </button>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    </Teleport>
</template>

<script lang="ts" setup>
import type { MarkdownRubyItem } from '@/assets/scripts/markdown/Parser';
import type { Instance } from 'tippy.js';

const props = withDefaults(defineProps<{
    items: MarkdownRubyItem[];
    attrs?: Record<string, string>;
}>(), {
    attrs: () => ({})
});

const rubyEl = ref<HTMLElement | null>(null);
const previewHostEl = ref<HTMLElement | null>(null);
const previewContentEl = ref<HTMLElement | null>(null);
const previewTheme = inject<Ref<string> | string>('rubyPreviewTheme', 'material');
const resolvedPreviewTheme = computed(() => typeof previewTheme === 'string' ? previewTheme : previewTheme.value);
const baseText = computed(() => props.items.map(item => item.base).join(''));
const readingText = computed(() => props.items.map(item => item.reading).join(''));
const copiedReadings = ref(false);
const copiedBases = ref(false);
let tooltip: Instance | null = null;
let readingCopyResetTimer: ReturnType<typeof setTimeout> | null = null;
let baseCopyResetTimer: ReturnType<typeof setTimeout> | null = null;

async function copyText(text: string) {
    if (!import.meta.client || !text) {
        return;
    }
    await navigator.clipboard.writeText(text);
}

function refreshTooltipContent() {
    if (tooltip && tooltip.state.isVisible) {
        renderTooltipContent(tooltip);
    }
}

function scheduleCopiedReset(kind: 'readings' | 'bases') {
    if (kind === 'readings' && readingCopyResetTimer) {
        clearTimeout(readingCopyResetTimer);
    }
    if (kind === 'bases' && baseCopyResetTimer) {
        clearTimeout(baseCopyResetTimer);
    }

    const timer = setTimeout(() => {
        if (kind === 'readings') {
            copiedReadings.value = false;
            readingCopyResetTimer = null;
            refreshTooltipContent();
            return;
        }
        copiedBases.value = false;
        baseCopyResetTimer = null;
        refreshTooltipContent();
    }, 1200);

    if (kind === 'readings') {
        readingCopyResetTimer = timer;
        return;
    }
    baseCopyResetTimer = timer;
}

async function handleTooltipCopy(kind: 'readings' | 'bases') {
    const text = kind === 'readings' ? readingText.value : baseText.value;
    await copyText(text);
    if (kind === 'readings') {
        copiedReadings.value = true;
    } else {
        copiedBases.value = true;
    }
    scheduleCopiedReset(kind);
    await nextTick();
    refreshTooltipContent();
}

function renderTooltipContent(instance: Instance) {
    if (!previewContentEl.value) {
        return;
    }

    const contentClone = previewContentEl.value.cloneNode(true) as HTMLElement;
    const buttons = contentClone.querySelectorAll<HTMLButtonElement>('.ruby-preview-copy-button[data-copy-kind]');
    buttons.forEach(button => {
        const kind = button.dataset.copyKind;
        if (kind !== 'readings' && kind !== 'bases') {
            return;
        }

        button.onclick = (event) => {
            event.preventDefault();
            event.stopPropagation();
            void handleTooltipCopy(kind);
        };
    });

    instance.setContent(contentClone);
}

onMounted(async () => {
    if (!rubyEl.value || !previewContentEl.value || props.items.length === 0) {
        return;
    }
    const { default: tippy } = await import('tippy.js');
    tooltip = tippy(rubyEl.value, {
        appendTo: document.body,
        theme: resolvedPreviewTheme.value,
        allowHTML: true,
        maxWidth: '100%',
        placement: 'top',
        interactive: true,
        hideOnClick: false,
        onShow(instance) {
            renderTooltipContent(instance);
        }
    });
});

watch(resolvedPreviewTheme, theme => {
    tooltip?.setProps({ theme });
});

onBeforeUnmount(() => {
    tooltip?.destroy();
    if (readingCopyResetTimer) {
        clearTimeout(readingCopyResetTimer);
        readingCopyResetTimer = null;
    }
    if (baseCopyResetTimer) {
        clearTimeout(baseCopyResetTimer);
        baseCopyResetTimer = null;
    }
    tooltip = null;
});
</script>

<style scoped>
.ruby-preview-host {
    display: none;
}

.ruby-preview-content {
    text-align: center;
}

.ruby-preview-copy-cell {
    white-space: nowrap;
}

.ruby-preview-copy-button {
    padding: 0.25rem 0.5rem;
    border: 1px solid currentColor;
    border-radius: 0.375rem;
    background: transparent;
    cursor: pointer;
    font: inherit;
}
</style>