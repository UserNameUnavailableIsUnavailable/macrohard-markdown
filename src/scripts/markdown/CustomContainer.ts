import type { Token } from "markdown-it/index.js";

const PATTERN = /^\{.+?\}$/

// 容器格式：
/// ::: { }
/// :::
///
/// 大括号内允许定义各种 HTML 属性，如： `{ #Foo .Bar width="114" }`，
/// 指定此容器 `id` 为 `Foo`，`class` 为 `Bar`，`width` 为 `114`。
/// 输出为 `<div id="Foo" class="Bar" width="114"></div>`
///
/// 容器允许多层嵌套，嵌套时，外层的 `:` 数量需要大于内层（至少 3 个），例如：
/// :::: { .columns }
///
/// ::: { .column }
//  第一栏
/// :::
///
/// ::: { .column }
/// 第二栏
/// :::
///
/// ::::

export function validate(params: string) {
  const token = params.trim();
  // {#foo .bar key="value{}{}{}"}
  if (!token.startsWith("{") || !token.endsWith("}")) {
    return false;
  }
  const content = token.slice(1, -1).trim();
  let begin = 0;
  let end = 0;
  let isQuoted = false;
  let quote = '';
  const illegalChars = ['"', "'", '{', '}']
  while (end < content.length) {
    const char = content[end];
    if (!isQuoted) {
      if (char === '"' || char === "'") {
        isQuoted = true;
        quote = char;
      } else if (char === '=') {
        const lookforward = content[end + 1];
        if (lookforward === '"' || lookforward === "'") {
          // quoted value
          end += 2;
          isQuoted = true;
          quote = lookforward;
          continue;
        } else {
          return false;
        }
      } else if (char in illegalChars) { // illegal quote
        return false;
      }
    } else {
      if (char === '\\') {
        end += 2;
        continue;
      } else if (char === quote) {
        isQuoted = false;
        quote = '';
      }
    }
    end++;
  }
  if (isQuoted) {
    return false;
  } else {
    return true;
  }
}

export const render = (tokens: Token[], index: number) => {
  const token = tokens[index]
  const m = token.attrs || []
  const attrList: string[] = []
  m.forEach(e => {
    attrList.push(`${e[0]}="${e[1]}"`)
  });
  if (tokens[index].nesting === 1) {
    return `<div ${attrList.join(' ')} >\n`
  } else {
    return "</div>\n"
  }
}
