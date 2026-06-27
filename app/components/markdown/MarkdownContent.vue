<template>
  <template v-for="(node, index) in nodes" :key="index">
    <CodeBlock
      v-if="node.type === 'code_block'"
      :code="node.code"
      :lang="node.lang"
      :attrs="node.attrs"
    />
    <MarkdownImage
      v-else-if="node.type === 'image'"
      :display="node.display"
      :attrs="node.attrs"
      :caption="node.caption"
    />
    <CodeInline
      v-else-if="node.type === 'inline_code'"
      :code="node.code"
      :attrs="node.attrs"
    />
    <Ruby
      v-else-if="node.type === 'ruby'"
      :items="node.items"
      :attrs="node.attrs"
    />
    <MathInline
      v-else-if="node.type === 'inline_math'"
      :formula="node.formula"
      :attrs="node.attrs"
    />
    <MathBlock
      v-else-if="node.type === 'block_math'"
      :formula="node.formula"
      :attrs="node.attrs"
    />
    <Heading
      v-else-if="node.type === 'heading'"
      :tag="node.tag"
      :attrs="node.attrs"
      :number="node.number"
    >
      <MarkdownContent :nodes="node.children" />
    </Heading>
    <Paragraph
      v-else-if="node.type === 'paragraph'"
      :attrs="node.attrs"
      :unwrap="node.unwrap"
    >
      <MarkdownContent :nodes="node.children" />
    </Paragraph>
    <Container
      v-else-if="node.type === 'container'"
      :attrs="node.attrs"
    >
      <MarkdownContent :nodes="node.children" />
    </Container>
    <TabsetPanel
      v-else-if="node.type === 'tabset'"
      :attrs="node.attrs"
      :items="node.items"
    >
      <template #content="{ item }">
        <MarkdownContent :nodes="item.children" />
      </template>
    </TabsetPanel>
    <OrderedList
      v-else-if="node.type === 'ordered_list'"
      :attrs="node.attrs"
    >
      <MarkdownContent :nodes="node.children" />
    </OrderedList>
    <UnorderedList
      v-else-if="node.type === 'unordered_list'"
      :attrs="node.attrs"
    >
      <MarkdownContent :nodes="node.children" />
    </UnorderedList>
    <MarkdownTable
      v-else-if="node.type === 'table'"
      :attrs="node.attrs"
      :rows="node.rows"
    />
    <FootnoteRef
      v-else-if="node.type === 'footnote_ref'"
      :id="node.id"
      :ref-id="node.refId"
      :caption="node.caption"
    />
    <FootnoteInline
      v-else-if="node.type === 'footnote_inline'"
      :id="node.id"
      :ref-id="node.refId"
      :caption="node.caption"
    />
    <FootnoteList
      v-else-if="node.type === 'footnote_list'"
      :attrs="node.attrs"
    >
      <MarkdownContent :nodes="node.children" />
    </FootnoteList>
    <FootnoteItem
      v-else-if="node.type === 'footnote_item'"
      :id="node.id"
      :attrs="node.attrs"
    >
      <MarkdownContent :nodes="node.children" />
    </FootnoteItem>
    <Bibliography
      v-else-if="node.type === 'bibliography'"
      :attrs="node.attrs"
    >
      <MarkdownContent :nodes="node.children" />
    </Bibliography>
    <BibliographyItem
      v-else-if="node.type === 'bibliography_item'"
      :id="node.id"
      :html="node.html"
    />
    <component v-else-if="node.type === 'element'" :is="node.tag" v-bind="node.attrs">
      <MarkdownContent :nodes="node.children" />
    </component>
    <InPlaceHtml v-else :html="node.html" />
  </template>
</template>

<script lang="ts" setup>
import type { MarkdownRenderNode } from '@/assets/scripts/markdown/Parser';
import InPlaceHtml from '@/components/InPlaceHtml.vue';
import Bibliography from './Bibliography.vue';
import BibliographyItem from './BibliographyItem.vue';
import CodeBlock from './CodeBlock.vue';
import CodeInline from './CodeInline.vue';
import Container from './Container.vue';
import FootnoteInline from './FootnoteInline.vue';
import FootnoteItem from './FootnoteItem.vue';
import FootnoteList from './FootnoteList.vue';
import FootnoteRef from './FootnoteRef.vue';
import Heading from './Heading.vue';
import MarkdownImage from './Image.vue';
import MathBlock from './MathBlock.vue';
import MathInline from './MathInline.vue';
import OrderedList from './OrderedList.vue';
import Paragraph from './Paragraph.vue';
import Ruby from './Ruby.vue';
import MarkdownTable from './Table.vue';
import TabsetPanel from '@/components/panel/TabsetPanel.vue';
import UnorderedList from './UnorderedList.vue';

defineOptions({
  name: 'MarkdownContent'
});

defineProps<{
  nodes: MarkdownRenderNode[];
}>();
</script>
