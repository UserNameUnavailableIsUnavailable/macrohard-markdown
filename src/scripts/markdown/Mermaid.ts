
mermaid.initialize({ startOnLoad: false });



document.querySelectorAll("pre code.language-mermaid").forEach((block) => {
  const code = block.textContent || "";
  const container = document.createElement("div");
  container.className = "mermaid";
  container.innerHTML = code;
  block.replaceWith(container);
});
