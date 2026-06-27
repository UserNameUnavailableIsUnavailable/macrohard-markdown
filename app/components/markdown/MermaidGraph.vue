<template>
	<svg ref="graphEl" class="mermaid-graph"></svg>
</template>

<script lang="ts" setup>
import { MermaidRenderer } from '@/assets/scripts/MermaidRenderer';
import { computed, inject, onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue';

const props = withDefaults(defineProps<{
	code: string;
	attrs?: Record<string, string>;
}>(), {
	attrs: () => ({})
});

const isDark = inject<Ref<boolean>>('isDark') ?? ref(true);
const cdnBase = inject<Ref<string> | string>('cdnBase', '/');
const resolvedCdnBase = computed(() => {
	const base = typeof cdnBase === 'string' ? cdnBase : cdnBase.value;
	return base.endsWith('/') ? base : `${base}/`;
});

const svgHostAttrs = computed(() => {
	const out: Record<string, string> = {};
	for (const [name, value] of Object.entries(props.attrs ?? {})) {
		if (name === 'filename') continue;
		out[name] = value;
	}
	return out;
});

const graphEl = ref<SVGSVGElement | null>(null);
let renderer: MermaidRenderer | null = null;
let renderVersion = 0;

function createRenderer() {
	renderer = new MermaidRenderer({
		js: `${resolvedCdnBase.value}mermaid/dist/mermaid.esm.min.mjs`,
		init: {
			startOnLoad: false,
			theme: isDark.value ? 'dark' : 'default',
			flowchart: { useMaxWidth: true },
			securityLevel: 'loose'
		}
	});
}

async function renderDiagram() {
	if (!graphEl.value) {
		return;
	}
	if (!renderer) {
		createRenderer();
	}
	const version = ++renderVersion;

	try {
		const svg = await renderer?.renderSvg(props.code);
		if (!svg || version !== renderVersion || !graphEl.value) {
			return;
		}

		const parsed = new DOMParser().parseFromString(svg, 'image/svg+xml');
		const renderedSvg = parsed.documentElement;
		if (!renderedSvg || renderedSvg.nodeName.toLowerCase() !== 'svg') {
			return;
		}

		const hostSvg = graphEl.value;
		for (const attr of Array.from(hostSvg.attributes)) {
			hostSvg.removeAttribute(attr.name);
		}
		for (const attr of Array.from(renderedSvg.attributes)) {
			try {
				hostSvg.setAttribute(attr.name, attr.value);
			} catch {
				// Ignore attributes that cannot be set in HTML SVG context.
			}
		}

		const hostClass = svgHostAttrs.value.class ?? '';
		const renderedClass = hostSvg.getAttribute('class') ?? '';
		const mergedClass = [renderedClass, hostClass, 'mermaid-graph']
			.flatMap(item => item.split(/\s+/g))
			.filter(Boolean)
			.filter((name, index, list) => list.indexOf(name) === index)
			.join(' ');
		if (mergedClass) {
			hostSvg.setAttribute('class', mergedClass);
		}

		for (const [name, value] of Object.entries(svgHostAttrs.value)) {
			if (name === 'class') continue;
			try {
				hostSvg.setAttribute(name, value);
			} catch {
				// Ignore attributes that cannot be set in HTML SVG context.
			}
		}

		hostSvg.replaceChildren(
			...Array.from(renderedSvg.childNodes).map(node => node.cloneNode(true))
		);
	} catch (err) {
		console.error(`Failed to render Mermaid graph: ${err}`);
	}
}

onMounted(() => {
	createRenderer();
	renderDiagram();
});

watch(() => props.code, () => {
	renderDiagram();
});

watch([isDark, resolvedCdnBase], () => {
	createRenderer();
	renderDiagram();
});

onBeforeUnmount(() => {
	renderVersion += 1;
	if (graphEl.value) {
		graphEl.value.replaceChildren();
	}
});
</script>

<style>
.mermaid-graph {
	display: inline-block;
	max-width: 100%;
	height: auto;
}
</style>
