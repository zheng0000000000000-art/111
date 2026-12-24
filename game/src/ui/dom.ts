/** 태그 하나를 만든다. 글은 늘 textContent로 넣는다. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K, props: { class?: string; text?: string; id?: string } = {}, children: Node[] = [],
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (props.class) node.className = props.class;
  if (props.id) node.id = props.id;
  if (props.text !== undefined) node.textContent = props.text;
  node.append(...children);
  return node;
}

export function button(text: string, onClick: () => void, cls = ''): HTMLButtonElement {
  const node = el('button', { text, class: cls });
  node.type = 'button';
  node.addEventListener('click', onClick);
  return node;
}

/** 값이 달라졌을 때만 고친다 */
export function setText(node: Node, text: string): void {
  if (node.textContent !== text) node.textContent = text;
}
