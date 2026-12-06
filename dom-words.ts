import type { WordRef } from "./document";

const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "SVG"]);

function closestBlock(node: Node, root: HTMLElement): Element {
  let cur: Element | null = node.parentElement;
  while (cur && cur !== root) {
    const tag = cur.tagName;
    if (
      tag === "P" ||
      tag === "DIV" ||
      tag === "LI" ||
      tag === "TR" ||
      tag === "H1" ||
      tag === "H2" ||
      tag === "H3" ||
      tag === "H4" ||
      tag === "H5" ||
      tag === "H6" ||
      tag === "BLOCKQUOTE"
    ) {
      return cur;
    }
    cur = cur.parentElement;
  }
  return root;
}

/**
 * Wraps each word inside an already-rendered document DOM in place
 * without cloning or stripping layout, styles, pages, tables, or images.
 */
export function indexWordsInPlace(root: HTMLElement): WordRef[] {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!node.nodeValue || !node.nodeValue.trim()) {
        return NodeFilter.FILTER_REJECT;
      }
      const parent = node.parentElement;
      if (!parent) return NodeFilter.FILTER_REJECT;
      if (SKIP_TAGS.has(parent.tagName)) return NodeFilter.FILTER_REJECT;
      if (parent.closest(".sdr-word")) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    },
  });

  const textNodes: Text[] = [];
  let current = walker.nextNode();
  while (current) {
    textNodes.push(current as Text);
    current = walker.nextNode();
  }

  const blockToParagraph = new Map<Element, number>();
  const words: WordRef[] = [];

  for (const textNode of textNodes) {
    const raw = textNode.nodeValue ?? "";
    const parts = raw.split(/(\s+)/);
    if (parts.length === 0) continue;

    const block = closestBlock(textNode, root);
    let paragraphIndex = blockToParagraph.get(block);
    if (paragraphIndex === undefined) {
      paragraphIndex = blockToParagraph.size;
      blockToParagraph.set(block, paragraphIndex);
    }

    const fragment = document.createDocumentFragment();
    for (const part of parts) {
      if (!part) continue;
      if (/^\s+$/.test(part)) {
        fragment.appendChild(document.createTextNode(part));
        continue;
      }

      const span = document.createElement("span");
      span.className = "sdr-word";
      span.dataset.wordIndex = String(words.length);
      span.textContent = part;
      span.style.cursor = "pointer";
      fragment.appendChild(span);

      words.push({
        index: words.length,
        paragraphIndex,
        text: part,
        element: span,
      });
    }

    textNode.parentNode?.replaceChild(fragment, textNode);
  }

  return words;
}
