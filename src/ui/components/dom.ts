// Helper kecil untuk membuat elemen DOM. Teks selalu lewat text node / textContent, tidak pernah innerHTML.

export interface ElementOptions {
  class?: string;
  text?: string;
  attrs?: Readonly<Record<string, string>>;
}

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  options: ElementOptions = {},
  children: ReadonlyArray<Node | string> = [],
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (options.class) element.className = options.class;
  if (options.text !== undefined) element.textContent = options.text;
  for (const [name, value] of Object.entries(options.attrs ?? {})) {
    element.setAttribute(name, value);
  }
  for (const child of children) {
    element.append(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return element;
}

/** `<option>` dengan teks & value aman. */
export function option(value: string, label: string, selected = false): HTMLOptionElement {
  const element = h('option', { text: label, attrs: { value } });
  element.selected = selected;
  return element;
}
