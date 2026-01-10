type Table = {
  type: "plain-horizontal" | "plain-vertical" | "horizontal" | "vertical" | "grid-horizontal" | "grid-vertical";
  horizontal_properties: HTMLElement[];
  vertical_properties: HTMLElement[];
  records: HTMLElement[][];
  caption: HTMLElement | null;
};

export default function MakeTable(doc: HTMLElement) {
  // find all divs with "data-as='table'" attribute
  const table_divs = doc.querySelectorAll("div[data-as='table']");
  table_divs.forEach((table_div) => {
    const type = table_div.getAttribute("data-type") || "plain-horizontal";
    // get properties (<ul> in <div data-type='properties'>)
    const horizontal_properties: HTMLElement[] = [];
    const vertical_properties: HTMLElement[] = [];
    const caption_element = table_div.querySelector("div[data-type='caption']") as HTMLElement | null;
    if (type !== "plain-horizontal" && type !== "plain-vertical") {
      const property_definitions = table_div.querySelectorAll("div[data-type='properties'] ul");
      if (type === "horizontal") {
        const property_element = property_definitions[0] ?? new NodeList();
        // get all first-level li elements
        const property_items = Array.from(property_element.children).filter((item) => item.tagName.toLowerCase() === "li");
        horizontal_properties.push(...(property_items as HTMLElement[]));
      } else if (type === "vertical") {
        const property_element = property_definitions[0] ?? new NodeList();
        // get all first-level li elements
        const property_items = Array.from(property_element.children).filter((item) => item.tagName.toLowerCase() === "li");
        vertical_properties.push(...(property_items as HTMLElement[]));
      } else if (type === "grid-horizontal") {
        const horizontal_property_element = property_definitions[0] ?? new NodeList();
        const vertical_property_element = property_definitions[1] ?? horizontal_property_element; // fallback to horizontal properties
        {
          // get all first-level li elements
          const property_items = Array.from(horizontal_property_element.children).filter((item) => item.tagName.toLowerCase() === "li");
          horizontal_properties.push(...(property_items as HTMLElement[]));
        }
        {
          // get all first-level li elements
          const property_items = Array.from(vertical_property_element.children).filter((item) => item.tagName.toLowerCase() === "li");
          vertical_properties.push(...(property_items as HTMLElement[]));
        }
      } else if (type === "grid-vertical") {
        const vertical_property_element = property_definitions[0] ?? new NodeList();
        const horizontal_property_element = property_definitions[1] ?? vertical_property_element; // fallback to vertical properties
        {
          // get all first-level li elements
          const property_items = Array.from(vertical_property_element.children).filter((item) => item.tagName.toLowerCase() === "li");
          vertical_properties.push(...(property_items as HTMLElement[]));
        }
        {
          // get all first-level li elements
          const property_items = Array.from(horizontal_property_element.children).filter((item) => item.tagName.toLowerCase() === "li");
          horizontal_properties.push(...(property_items as HTMLElement[]));
        }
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
      horizontal_properties: horizontal_properties,
      vertical_properties: vertical_properties,
      records: records,
      caption: caption_element
    };
    const attributes: { [key: string]: string } = {};
    // copy all attributes from table_div to attributes object
    for (const attr of Array.from(table_div.attributes)) {
      attributes[attr.name] = attr.value;
    }
    let table_element: HTMLTableElement;
    console.log(table);
    switch (table.type) {
      case "plain-horizontal":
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

function MakePlainTable(table: Omit<Table, "horizontal_properties" | "vertical_properties">): HTMLTableElement {
  if (table.type === "plain-vertical") { // vertical plain table, convert to horizontal
    // transpose
    const transposed_records: HTMLElement[][] = [];
    let max_cells = 0;
    for (const record of table.records) {
      if (record.length > max_cells) {
        max_cells = record.length;
      }
    }
    for (let j = 0; j < max_cells; j++) {
      transposed_records[j] = new Array(table.records.length);
      for (let i = 0; i < table.records.length; i++) {
        if (table.records[i][j]) {
          transposed_records[j][i] = table.records[i][j];
        }
      }
    }
    table.records = transposed_records;
  }
  const tableEl = document.createElement("table");
  if (table.caption) {
    const caption = ChangeTagName(table.caption, "caption") as HTMLTableCaptionElement;
    tableEl.appendChild(caption);
  }
  const tbodyEl = document.createElement("tbody");
  tableEl.appendChild(tbodyEl);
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
    tbodyEl.appendChild(row);
  });
  return tableEl;
}

// in a horizontal table, each row represents a record, and each column represents a property
function MakeHorizontalTable(table: Table): HTMLTableElement {
  const grid = table.type.startsWith("grid");
  const tableEl = document.createElement("table");
  if (table.caption) {
    const caption = ChangeTagName(table.caption, "caption") as HTMLTableCaptionElement;
    tableEl.appendChild(caption);
  }
  // create header
  const theadEl = document.createElement("thead");
  const headerRow = document.createElement("tr");
  // insert an empty th at the start if grid
  if (grid) {
    const emptyTh = document.createElement("th");
    headerRow.appendChild(emptyTh);
  }
  table.horizontal_properties.forEach((prop) => {
    const th = ChangeTagName(prop, "th") as HTMLTableCellElement;
    // append th to headerRow
    headerRow.appendChild(th);
  });
  theadEl.appendChild(headerRow);
  tableEl.appendChild(theadEl);
  // create body
  const tbodyEl = document.createElement("tbody");
  tableEl.appendChild(tbodyEl);
  table.records.forEach((record) => {
    const row = document.createElement("tr");
    record.forEach((cell) => {
      const td = ChangeTagName(cell, "td") as HTMLTableCellElement;
      // append td to row
      row.appendChild(td);
    });
    tbodyEl.appendChild(row);
  });
  tableEl.appendChild(tbodyEl);
  return tableEl;
}

// in a vertical table, each column represents a record, and each row represents a property
function MakeVerticalTable(table: Table) {
  const grid = table.type.startsWith("grid");
  const tableEl = document.createElement("table");
  if (table.caption) {
    const caption = ChangeTagName(table.caption, "caption") as HTMLTableCaptionElement;
    tableEl.appendChild(caption);
  }
  const tbodyEl = document.createElement("tbody");
  tableEl.appendChild(tbodyEl);
  // reverse properties and records (make them stacks so we can pop from them to form rows)
  table.vertical_properties.reverse();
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
  transposed_records.push(table.horizontal_properties); // header row
  let row_number = grid ? -1 : 0; // -1 indicates the header row in grid table
  while (table.vertical_properties.length > 0 || transposed_records.length > 0) {
    // a cell may specify rowspan, so we have to make cells until both stacks are empty
    const row = document.createElement("tr");
    if (row_number === -1) {
      // insert an empty th at the start
      const emptyTh = document.createElement("th");
      row.appendChild(emptyTh);
    } else {
      const prop = table.vertical_properties.pop();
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
    tbodyEl.appendChild(row);
    row_number++;
  }
  return tableEl;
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
