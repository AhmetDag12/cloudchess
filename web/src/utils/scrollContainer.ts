/**
 * Kapsayıcı-odaklı kaydırma yardımcıları.
 * Element.scrollIntoView() üst kapsayıcıları ve window'u kaydırabildiği için
 * yalnızca hedef kaydırılabilir kutunun scrollTop/scrollLeft değerini günceller.
 */

export function scrollContainerToBottom(container: HTMLElement | null): void {
  if (!container) return;
  container.scrollTop = container.scrollHeight;
}

export function scrollChildIntoContainer(
  container: HTMLElement | null,
  child: HTMLElement | null,
  padding = 12
): void {
  if (!container || !child) return;
  const cRect = container.getBoundingClientRect();
  const elRect = child.getBoundingClientRect();
  const topDelta = elRect.top - cRect.top;
  const bottomDelta = elRect.bottom - cRect.bottom;

  if (topDelta < padding) {
    container.scrollTop = Math.max(0, container.scrollTop + topDelta - padding);
  } else if (bottomDelta > -padding) {
    const maxScroll = Math.max(0, container.scrollHeight - container.clientHeight);
    container.scrollTop = Math.min(maxScroll, container.scrollTop + bottomDelta + padding);
  }
}

export function scrollChipIntoHorizontalContainer(
  container: HTMLElement | null,
  child: HTMLElement | null,
  padding = 12
): void {
  if (!container || !child) return;
  const cRect = container.getBoundingClientRect();
  const elRect = child.getBoundingClientRect();
  const leftDelta = elRect.left - cRect.left;
  const rightDelta = elRect.right - cRect.right;

  if (leftDelta < padding) {
    container.scrollLeft = Math.max(0, container.scrollLeft + leftDelta - padding);
  } else if (rightDelta > -padding) {
    const maxScroll = Math.max(0, container.scrollWidth - container.clientWidth);
    container.scrollLeft = Math.min(maxScroll, container.scrollLeft + rightDelta + padding);
  }
}
