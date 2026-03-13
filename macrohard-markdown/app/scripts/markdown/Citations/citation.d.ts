declare module "@citation-js/core" {
  export class Cite {
    constructor(input: string | object | object[]);
    get(format: { type: "json" }): object[];
  }
  export = Cite;
}
