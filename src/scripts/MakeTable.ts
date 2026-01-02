type Table = {
  type: "plain" | "horizontal" | "vertical" | "grid-horizontal" | "grid-vertical";
  properties: HTMLElement[];
  records: HTMLElement[][];
};

export default function MakeTable(doc: HTMLElement) {
  // find all divs with "data-as='table'" attribute
  const table_divs = doc.querySelectorAll("div[data-as='table']");
  table_divs.forEach((table_div) => {
    const type = table_div.getAttribute("data-type") || "plain";
    // get properties (<ul> in <div data-type='properties'>)
    const properties: HTMLElement[] = [];
    if (type !== "plain") {
      const property_elements = table_div.querySelector("div[data-type='properties'] ul");
      if (property_elements) {
        // get all first-level li elements
        const property_items = Array.from(property_elements.children).filter((item) => item.tagName.toLowerCase() === "li");
        property_items.forEach((item) => {
          properties.push(item as HTMLElement);
        });
      }
    }
    // get records (<ul> in <div data-type='records'>)
    const record_elements = table_div.querySelectorAll("div[data-type='record'] ul");
    const records: HTMLElement[][] = [];
    for (const record_element of record_elements) {
      if (record_element) {
        // get all first-level li elements
        const record_items = Array.from(record_element.children).filter((item) => item.tagName.toLowerCase() === "li");
        records.push(record_items as HTMLElement[]);
      }
    }
    const table: Table = {
      type: type as Table["type"],
      properties: properties,
      records: records
    };
    const attributes: { [key: string]: string } = {};
    // copy all attributes from table_div to attributes object
    for (const attr of Array.from(table_div.attributes)) {
      attributes[attr.name] = attr.value;
    }
    let table_element: HTMLTableElement;
    console.log(table);
    switch (table.type) {
      case "plain":
        table_element = MakePlainTable(table);
        break;
      case "horizontal": // fall through
      case "grid-horizontal":
        table_element = MakeHorizontalTable(table);
        break;
      case "vertical": // fall through
      case "grid-vertical":
        table_element = MakeVerticalTable(table);
        break;
      default:
        table_element = MakePlainTable(table);
    }
    // set all attributes to table_element
    for (const [key, value] of Object.entries(attributes)) {
      table_element.setAttribute(key, value);
    }
    // replace table_div with table_element
    table_div.parentNode?.replaceChild(table_element, table_div);
  });
}

function MakePlainTable(table: Table): HTMLTableElement {
  const el = document.createElement("table");
  table.records.forEach((record) => {
    const row = document.createElement("tr");
    record.forEach((cell) => {
      // create td element
      const td = document.createElement("td");
      // inherit all attributes from cell
      for (const attr of Array.from(cell.attributes)) {
        td.setAttribute(attr.name, attr.value);
      }
      // move all child nodes from cell to td
      while (cell.firstChild) {
        td.appendChild(cell.firstChild);
      }
      // append td to row
      row.appendChild(td);
    });
    el.appendChild(row);
  });
  return el;
}

// in a horizontal table, each row represents a record, and each column represents a property
function MakeHorizontalTable(table: Table): HTMLTableElement {
  const grid = table.type.startsWith("grid");
  const el = document.createElement("table");
  // create header
  const thead = document.createElement("thead");
  const headerRow = document.createElement("tr");
  // insert an empty th at the start if grid
  if (grid) {
    const emptyTh = document.createElement("th");
    headerRow.appendChild(emptyTh);
  }
  table.properties.forEach((prop) => {
    const th = ChangeTagName(prop, "th") as HTMLTableCellElement;
    // append th to headerRow
    headerRow.appendChild(th);
  });
  thead.appendChild(headerRow);
  el.appendChild(thead);
  // create body
  const tbody = document.createElement("tbody");
  table.records.forEach((record) => {
    const row = document.createElement("tr");
    record.forEach((cell) => {
      const td = ChangeTagName(cell, "td") as HTMLTableCellElement;
      // append td to row
      row.appendChild(td);
    });
    tbody.appendChild(row);
  });
  el.appendChild(tbody);
  return el;
}

// in a vertical table, each column represents a record, and each row represents a property
function MakeVerticalTable(table: Table) {
  const grid = table.type.startsWith("grid");
  const el = document.createElement("table");
  // reverse properties and records (make them stacks so we can pop from them to form rows)
  table.properties.reverse();
  // transpose records
  // compute max number of cells in each record
  let max_cells = 0;
  for (const record of table.records) {
    if (record.length > max_cells) {
      max_cells = record.length;
    }
  }
  const transposed_records: HTMLElement[][] = new Array(max_cells);
  for (let j = 0; j < max_cells; j++) {
    transposed_records[j] = new Array(table.records.length);
    for (let i = 0; i < table.records.length; i++) {
      if (table.records[i][j]) {
        transposed_records[j][i] = table.records[i][j];
      }
    }
  }
  transposed_records.reverse();
  let row_number = grid ? -1 : 0; // -1 indicates the header row in grid table
  while (table.properties.length > 0 || transposed_records.length > 0) {
    // a cell may specify rowspan, so we have to make cells until both stacks are empty
    const row = document.createElement("tr");
    if (row_number === -1) {
      // insert an empty th at the start
      const emptyTh = document.createElement("th");
      row.appendChild(emptyTh);
    } else {
      const prop = table.properties.pop();
      if (prop) {
        const th = ChangeTagName(prop, "th") as HTMLTableCellElement;
        row.appendChild(th);
      }
    }
    const cell_tag = row_number === -1 ? "th" : "td"; // header row uses th
    const fields = transposed_records.pop(); // fields of each property
    if (fields) {
      fields.forEach((cell) => {
        const td = ChangeTagName(cell, cell_tag) as HTMLTableCellElement;
        row.appendChild(td);
      });
    }
    el.appendChild(row);
    row_number++;
  }
  return el;
}

function ChangeTagName(el: HTMLElement, newTagName: string): HTMLElement {
  const newEl = document.createElement(newTagName);
  // copy attributes
  for (const attr of Array.from(el.attributes)) {
    newEl.setAttribute(attr.name, attr.value);
  }
  // move child nodes
  while (el.firstChild) {
    newEl.appendChild(el.firstChild);
  }
  return newEl;
}
