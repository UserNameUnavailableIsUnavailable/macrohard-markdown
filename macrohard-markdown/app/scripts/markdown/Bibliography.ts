import { Cite } from "@citation-js/core";
import { BibLatexParser, CSLExporter, type CSLEntry } from 'biblatex-csl-converter';
import "@citation-js/plugin-doi";
import type MarkdownIt from "markdown-it";

type Config = {
  csl: string;
  lang: "en-US";
  format: "html";
};

