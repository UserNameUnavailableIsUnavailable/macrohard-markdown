import type { Token } from "markdown-it/index.js";

const PATTERN = /^\{.+?\}$/

// 容器格式：
/// ::: { }
/// :::
///
/// 大括号内允许定义各种 HTML 属性，如： `{ #Foo .Bar width="114" }`，
/// 指定此容器 `id` 为 `Foo`，`class` 为 `Bar`，`width` 为 `114`。
/// 输出为 `<div id="Foo" class="Bar" width="114"></div>`
/// `teleport="target"` 会将容器内容移动到 `id="target"` 的元素中；旧的 `teleport-to` 不再生效。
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
    if (!char) {
      break;
    }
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
      } else if (illegalChars.includes(char)) { // illegal quote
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
  if (!token) {
    return "";
  }
  const m = token.attrs || []
  const attrList: string[] = []
  const customTag = token.attrGet("is") || token.attrGet("data-is");
  if (customTag) {
    token.tag = customTag;
  }
  m.forEach(e => {
    if (e[0] !== "is" && e[0] !== "data-is") {
      attrList.push(`${e[0]}="${e[1]}"`);
    }
  });
  if (token.tag !== "div" && token.nesting === 1) { // opening tag
    // find the matching closing tag, change its tag too
    let nesting = 1;
    for (let i = index + 1; i < tokens.length; i++) {
      const test = tokens[i]; // the token to be tested
      if (!test) {
        continue;
      }
      nesting += test.nesting;
      if (nesting === 0) { // if nesting is reset to 0, then we have found the matching token
        test.tag = token.tag;
        break;
      }
    }

  }
  const open = `<${token.tag} ${attrList.join(' ')}>\n`;
  const close = `</${token.tag}>\n`;
  if (token.nesting === 1) {
    return open;
  } else {
    return close;
  }
}
