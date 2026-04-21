import type { ElementPayload } from '../core/models';

const INTERACTIVE_SELECTOR = 'button, a, input, select, textarea, [role="button"], [onclick]';

export function isInteractiveElement(element: Element | null): boolean {
  return Boolean(element?.closest(INTERACTIVE_SELECTOR));
}

export function buildDomPath(element: Element): string {
  const parts: string[] = [];
  let current: Element | null = element;

  while (current) {
    const tag = current.tagName.toLowerCase();
    const idPart = current.id ? `#${current.id}` : '';
    const classPart = current.classList.length > 0 ? `.${Array.from(current.classList).slice(0, 2).join('.')}` : '';
    parts.unshift(`${tag}${idPart}${classPart}`);

    const rootNode: Node = current.getRootNode();
    const host: Element | null = rootNode instanceof ShadowRoot ? rootNode.host : null;
    current = host ?? current.parentElement;
  }

  return parts.join(' > ');
}

export function isFixedOrSticky(element: HTMLElement): boolean {
  let node: HTMLElement | null = element;
  while (node) {
    const position = window.getComputedStyle(node).position;
    if (position === 'fixed' || position === 'sticky') {
      return true;
    }

    const rootNode: Node = node.getRootNode();
    const host: Element | null = rootNode instanceof ShadowRoot ? rootNode.host : null;
    node = host instanceof HTMLElement ? host : node.parentElement;
  }

  return false;
}

export function inspectElement(target: HTMLElement, clickEvent: MouseEvent): ElementPayload {
  const rect = target.getBoundingClientRect();
  const fixed = isFixedOrSticky(target);
  const computed = window.getComputedStyle(target);

  const properties = ['display', 'position', 'z-index', 'font-size', 'color', 'background-color', 'margin', 'padding'];
  const computedStyles: Record<string, string> = {};
  for (const property of properties) {
    computedStyles[property] = computed.getPropertyValue(property);
  }

  return {
    tagName: target.tagName.toLowerCase(),
    domPath: buildDomPath(target),
    classList: Array.from(target.classList),
    textSnippet: target.textContent?.trim().slice(0, 300),
    ariaLabel: target.getAttribute('aria-label') ?? undefined,
    role: target.getAttribute('role') ?? undefined,
    boundingRect: {
      x: rect.x,
      y: fixed ? rect.y : rect.y + window.scrollY,
      width: rect.width,
      height: rect.height,
    },
    computedStyles,
    isFixedOrSticky: fixed,
  };
}

export function getMarkerY(target: HTMLElement, clickEvent: MouseEvent): number {
  return isFixedOrSticky(target) ? clickEvent.clientY : clickEvent.clientY + window.scrollY;
}
