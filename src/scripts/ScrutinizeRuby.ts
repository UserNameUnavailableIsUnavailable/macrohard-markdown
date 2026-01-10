// Preview <ruby> tags
// Given a <ruby> tag
// <ruby><rb>漢</rb><rt>かん</rt><rb>字</rb><rt>じ</rt></ruby>
// Note that <rb> is optional in HTML5, so the following is also valid:
// <ruby>漢<rt>かん</rt>字<rt>じ</rt></ruby>
// it generates a table like below:
// <table>
// <tr><td>かん</td><td>じ</td></tr>
// <tr><th>漢</th><th>字</th></tr>
// </table>

import MergeIcon from "/assets/icons/ruby-preview-merge.svg";
import SplitIcon from "/assets/icons/ruby-preview-split.svg";

export function ScrutinizeRuby(el: HTMLElement): HTMLElement | null {
  // el must be a <ruby> element
  if (el.tagName.toLowerCase() !== "ruby") {
    return null;
  }
  const pairs: { base: string; title: string }[] = [];
  for (let i = 0; i < el.childNodes.length; i += 2) {
    const node = el.childNodes[i];
    const nextNode = el.childNodes[i + 1];
    let base = "";
    let title = "";
    if (
      node.nodeType === Node.ELEMENT_NODE &&
      (node as HTMLElement).tagName.toLowerCase() === "rt"
    ) {
      // missing base
      title = (node as HTMLElement).innerHTML;
      i++;
    } else if (node.nodeType === Node.TEXT_NODE) {
      base = node.textContent || "";
    }
    if (
      nextNode &&
      nextNode.nodeType === Node.ELEMENT_NODE &&
      (nextNode as HTMLElement).tagName.toLowerCase() === "rt"
    ) {
      title = (nextNode as HTMLElement).innerHTML;
    } else {
      // missing title
    }
    pairs.push({ base, title });
  }
  if (pairs.length === 0) {
    return null;
  }
  const container = document.createElement("div");
  container.style.textAlign = "center";
  const table_merged = document.createElement("table");
  table_merged.className = "ruby-preview-table";
  table_merged.style.display = "block";
  {
    // titles row
    const titleRow = document.createElement("tr");
    const titleTh = document.createElement("th");
    for (const pair of pairs) {
      const span = document.createElement("span");
      span.innerHTML = pair.title;
      titleTh.appendChild(span);
    }
    titleRow.appendChild(titleTh);
    table_merged.appendChild(titleRow);
    // bases row
    const baseRow = document.createElement("tr");
    const baseTh = document.createElement("th");
    for (const pair of pairs) {
      const span = document.createElement("span");
      span.innerHTML = pair.base;
      baseTh.appendChild(span);
    }
    baseRow.appendChild(baseTh);
    table_merged.appendChild(baseRow);
  }
  if (pairs.length > 1) {
    const table_split = document.createElement("table");
    table_split.className = "ruby-preview-table";
    table_split.style.display = "block";
    table_merged.style.display = "none";
    {
      // titles row
      const titleRow = document.createElement("tr");
      for (const pair of pairs) {
        const td = document.createElement("td");
        td.innerHTML = pair.title;
        titleRow.appendChild(td);
      }
      table_split.appendChild(titleRow);
      // bases row
      const baseRow = document.createElement("tr");
      for (const pair of pairs) {
        const th = document.createElement("th");
        th.innerHTML = pair.base;
        baseRow.appendChild(th);
      }
      table_split.appendChild(baseRow);
    }
    const button = document.createElement("button");
    // add split / merge icon
    const img = document.createElement("img");
    img.src = MergeIcon;
    img.alt = "merge view";
    img.style.width = "2em";
    img.style.height = "2em";
    button.appendChild(img);
    let showingMerged = false;
    button.onclick = () => {
      if (showingMerged) {
        // switch to split
        table_merged.style.display = "none";
        table_split.style.display = "block";
        showingMerged = false;
        img.src = MergeIcon;
        img.alt = "merge view";
      } else {
        // switch to combined
        table_split.style.display = "none";
        table_merged.style.display = "block";
        showingMerged = true;
        img.src = SplitIcon;
        img.alt = "split view";
      }
    };
    container.appendChild(button);
    container.appendChild(table_split);
  }
  container.appendChild(table_merged);
  return container;
}
