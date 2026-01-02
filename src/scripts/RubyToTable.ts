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


export default function RubyToTable(el: HTMLElement): string {
  // el must be a <ruby> element
  if (el.tagName.toLowerCase() !== "ruby") {
    return "";
  }
  const pairs: { base: string; title: string }[] = [];
  for (let i = 0; i < el.childNodes.length; i += 2) {
    const node = el.childNodes[i];
    const nextNode = el.childNodes[i + 1];
    let base = "";
    let title = "";
    if (node.nodeType === Node.ELEMENT_NODE && (node as HTMLElement).tagName.toLowerCase() === "rt") {
      // missing base
      title = (node as HTMLElement).innerHTML;
      i++;
    } else if (node.nodeType === Node.TEXT_NODE) {
      base = node.textContent || "";
    }
    if (nextNode && nextNode.nodeType === Node.ELEMENT_NODE && (nextNode as HTMLElement).tagName.toLowerCase() === "rt") {
      title = (nextNode as HTMLElement).innerHTML;
    } else {
      // missing title
    }
    pairs.push({ base, title });
  }
  if (pairs.length === 0) {
    return "";
  }
  let table = "<table class='ruby-preview-table'>";
  // titles row
  table += "<tr>";
  for (const pair of pairs) {
    table += `<td>${pair.title}</td>`;
  }
  table += "</tr>";
  // bases row
  table += "<tr>";
  for (const pair of pairs) {
    table += `<th>${pair.base}</th>`;
  }
  table += "</tr>";
  table += "</table>";
  console.log(pairs)
  return table;
}
