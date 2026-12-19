export function photoArrowStep(event: KeyboardEvent): 1 | -1 | undefined {
  if (event.defaultPrevented || event.isComposing) return;
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.key === "ArrowRight") return 1;
  if (event.key === "ArrowLeft") return -1;
}
