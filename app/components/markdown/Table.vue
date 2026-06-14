<template>
  <table v-bind="tableAttrs">
    <thead v-if="renderedRows.head.length > 0">
      <tr v-for="(row, rowIndex) in renderedRows.head" :key="`h-${rowIndex}`" v-bind="row.attrs">
        <component
          :is="cell.head ? 'th' : 'td'"
          v-for="(cell, cellIndex) in visibleCells(row.cells)"
          :key="`h-${rowIndex}-${cellIndex}`"
          v-bind="cellAttrs(cell)"
        >
          <MarkdownContent :nodes="cell.children" />
        </component>
      </tr>
    </thead>
    <tbody v-if="renderedRows.body.length > 0">
      <tr v-for="(row, rowIndex) in renderedRows.body" :key="`b-${rowIndex}`" v-bind="row.attrs">
        <component
          :is="cell.head ? 'th' : 'td'"
          v-for="(cell, cellIndex) in visibleCells(row.cells)"
          :key="`b-${rowIndex}-${cellIndex}`"
          v-bind="cellAttrs(cell)"
        >
          <MarkdownContent :nodes="cell.children" />
        </component>
      </tr>
    </tbody>
  </table>
</template>

<script lang="ts" setup>
import type { MarkdownRenderNode, MarkdownTableCell, MarkdownTableRow } from '@/assets/scripts/markdown/Parser';
import MarkdownContent from './MarkdownContent.vue';

type HeaderStyle = 'default' | 'vertical' | 'horizontal' | 'both';

type RenderCell = MarkdownTableCell & {
  hidden: boolean;
  head: boolean;
  scope?: 'col' | 'row';
  rowSpan: number;
  colSpan: number;
};

type RenderRow = {
  attrs: Record<string, string>;
  cells: RenderCell[];
};

const CONTROL_ATTRS = new Set(['head-style', 'headStyle', 'transpose', 'merge']);
const CONTROL_CLASSES = new Set([
  'transpose',
  'merge',
  'head-style-default',
  'head-style-vertical',
  'head-style-horizontal',
  'head-style-both'
]);

const props = defineProps<{
  attrs: Record<string, string>;
  rows: MarkdownTableRow[];
}>();

const tableAttrs = computed(() => {
  const attrs: Record<string, string> = {};
  Object.entries(props.attrs).forEach(([name, value]) => {
    if (!CONTROL_ATTRS.has(name)) {
      attrs[name] = value;
    }
  });
  if (attrs.class) {
    const className = attrs.class.split(/\s+/g).filter(name => name && !CONTROL_CLASSES.has(name)).join(' ');
    if (className) {
      attrs.class = className;
    } else {
      delete attrs.class;
    }
  }
  return attrs;
});

const renderedRows = computed(() => {
  const headStyle = resolveHeaderStyle(props.attrs['head-style'] ?? props.attrs.headStyle, classList(props.attrs));
  const shouldTranspose = hasFlag(props.attrs, 'transpose');
  const shouldMerge = hasFlag(props.attrs, 'merge');
  const normalizedRows = normalizeRows(props.rows);
  const firstRowEmpty = normalizedRows[0]?.cells.every(isEmptyCell) ?? true;
  const hasHorizontalHeader = headStyle === 'default' || headStyle === 'horizontal' || headStyle === 'both';
  const hasVerticalHeader = headStyle === 'vertical' || headStyle === 'both';
  const shouldDropEmptyHeader = (headStyle === 'default' || headStyle === 'vertical') && firstRowEmpty;
  const headSource = hasHorizontalHeader && !shouldDropEmptyHeader && normalizedRows[0] ? [normalizedRows[0]] : [];
  const bodySource = shouldDropEmptyHeader ? normalizedRows.slice(1) : hasHorizontalHeader ? normalizedRows.slice(1) : normalizedRows;
  const head = toRenderRows(headSource, true, hasVerticalHeader);
  const body = toRenderRows(bodySource, false, hasVerticalHeader);

  if (shouldMerge) {
    mergeRows(head);
    mergeRows(body);
  }

  return shouldTranspose ? transposeRenderedRows(head, body) : { head, body };
});

function resolveHeaderStyle(value: string | undefined, classes: Set<string>): HeaderStyle {
  if (value === 'vertical' || value === 'horizontal' || value === 'both') {
    return value;
  }
  if (classes.has('head-style-vertical')) return 'vertical';
  if (classes.has('head-style-horizontal')) return 'horizontal';
  if (classes.has('head-style-both')) return 'both';
  return 'default';
}

function hasFlag(attrs: Record<string, string>, name: string) {
  return (Object.prototype.hasOwnProperty.call(attrs, name) && attrs[name] !== 'false') || classList(attrs).has(name);
}

function classList(attrs: Record<string, string>) {
  return new Set((attrs.class ?? '').split(/\s+/g).filter(Boolean));
}

function normalizeRows(rows: MarkdownTableRow[]): MarkdownTableRow[] {
  const width = Math.max(0, ...rows.map(row => row.cells.length));
  return rows.map(row => ({
    attrs: { ...row.attrs },
    cells: Array.from({ length: width }, (_, index) => cloneCell(row.cells[index] ?? emptyCell()))
  }));
}

function emptyCell(): MarkdownTableCell {
  return { attrs: {}, children: [] };
}

function cloneCell(cell: MarkdownTableCell): MarkdownTableCell {
  return {
    attrs: { ...cell.attrs },
    children: cell.children
  };
}

function toRenderRows(rows: MarkdownTableRow[], headSection: boolean, verticalHeader: boolean): RenderRow[] {
  return rows.map(row => ({
    attrs: { ...row.attrs },
    cells: row.cells.map((cell, index) => {
      const scope = headSection ? 'col' : verticalHeader && index === 0 ? 'row' : undefined;
      return {
        ...cloneCell(cell),
        hidden: false,
        head: headSection || Boolean(scope),
        scope,
        rowSpan: 1,
        colSpan: 1
      };
    })
  }));
}

function visibleCells(cells: RenderCell[]) {
  return cells.filter(cell => !cell.hidden);
}

function cellAttrs(cell: RenderCell) {
  const attrs = { ...cell.attrs };
  if (cell.scope) attrs.scope = cell.scope;
  if (cell.rowSpan > 1) attrs.rowspan = String(cell.rowSpan);
  if (cell.colSpan > 1) attrs.colspan = String(cell.colSpan);
  return attrs;
}

function mergeRows(rows: RenderRow[]) {
  rows.forEach(row => row.cells.forEach(cell => {
    cell.hidden = false;
    cell.rowSpan = 1;
    cell.colSpan = 1;
  }));

  for (let rowIndex = 0; rowIndex < rows.length; rowIndex++) {
    for (let cellIndex = 0; cellIndex < rows[rowIndex]!.cells.length; cellIndex++) {
      const cell = rows[rowIndex]!.cells[cellIndex]!;
      if (cell.hidden || isEmptyCell(cell)) {
        continue;
      }
      const rectangle = findLargestEmptyRectangle(rows, rowIndex, cellIndex);
      if (rectangle.rowSpan === 1 && rectangle.colSpan === 1) {
        continue;
      }
      cell.rowSpan = rectangle.rowSpan;
      cell.colSpan = rectangle.colSpan;
      for (let r = rowIndex; r < rowIndex + rectangle.rowSpan; r++) {
        for (let c = cellIndex; c < cellIndex + rectangle.colSpan; c++) {
          if (r !== rowIndex || c !== cellIndex) {
            rows[r]!.cells[c]!.hidden = true;
          }
        }
      }
    }
  }
}

function findLargestEmptyRectangle(rows: RenderRow[], rowIndex: number, cellIndex: number) {
  let best = { rowSpan: 1, colSpan: 1, area: 1 };
  let maxWidth = rows[rowIndex]!.cells.length - cellIndex;

  for (let rowSpan = 1; rowIndex + rowSpan - 1 < rows.length; rowSpan++) {
    const currentRow = rows[rowIndex + rowSpan - 1]!;
    let rowWidth = 0;
    for (let col = cellIndex; col < cellIndex + maxWidth; col++) {
      const candidate = currentRow.cells[col];
      const isOrigin = rowSpan === 1 && col === cellIndex;
      if (!candidate || candidate.hidden || (!isOrigin && !isEmptyCell(candidate))) {
        break;
      }
      rowWidth++;
    }
    maxWidth = Math.min(maxWidth, rowWidth);
    if (maxWidth <= 0) {
      break;
    }
    const area = rowSpan * maxWidth;
    if (area > best.area) {
      best = { rowSpan, colSpan: maxWidth, area };
    }
  }

  return best;
}

function transposeRenderedRows(head: RenderRow[], body: RenderRow[]) {
  const sourceRows = [...head, ...body];
  const sourceCells = expandCells(sourceRows);
  const height = sourceCells.length;
  const width = Math.max(0, ...sourceCells.map(row => row.length));
  const transposedGrid: Array<Array<RenderCell | null>> = Array.from({ length: width }, () => Array.from({ length: height }, () => null));

  for (let rowIndex = 0; rowIndex < height; rowIndex++) {
    for (let cellIndex = 0; cellIndex < width; cellIndex++) {
      const cell = sourceCells[rowIndex]?.[cellIndex];
      if (!cell) {
        continue;
      }
      transposedGrid[cellIndex]![rowIndex] = {
        ...cell,
        attrs: { ...cell.attrs },
        rowSpan: cell.colSpan,
        colSpan: cell.rowSpan,
        scope: cell.scope === 'col' ? 'row' : cell.scope === 'row' ? 'col' : cell.scope
      };
    }
  }

  return {
    head: [],
    body: transposedGrid.map(cells => ({
      attrs: {},
      cells: cells.filter((cell): cell is RenderCell => Boolean(cell))
    }))
  };
}

function expandCells(rows: RenderRow[]) {
  const grid: Array<Array<RenderCell | null>> = [];
  rows.forEach((row, rowIndex) => {
    grid[rowIndex] ??= [];
    let columnIndex = 0;
    row.cells.forEach(cell => {
      if (cell.hidden) {
        return;
      }
      while (grid[rowIndex]![columnIndex]) {
        columnIndex++;
      }
      grid[rowIndex]![columnIndex] = cell;
      for (let rowSpan = 0; rowSpan < cell.rowSpan; rowSpan++) {
        grid[rowIndex + rowSpan] ??= [];
        for (let colSpan = 0; colSpan < cell.colSpan; colSpan++) {
          if (rowSpan !== 0 || colSpan !== 0) {
            grid[rowIndex + rowSpan]![columnIndex + colSpan] = null;
          }
        }
      }
      columnIndex++;
    });
  });
  return grid;
}

function isEmptyCell(cell: Pick<MarkdownTableCell, 'children'>) {
  return cell.children.length === 0 || cell.children.every(isEmptyNode);
}

function isEmptyNode(node: MarkdownRenderNode): boolean {
  if (node.type === 'html') {
    return node.html.replace(/<[^>]*>/g, '').trim().length === 0;
  }
  if ('children' in node) {
    return node.children.every(isEmptyNode);
  }
  return false;
}
</script>
