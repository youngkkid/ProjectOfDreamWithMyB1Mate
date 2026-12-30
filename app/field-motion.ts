// Observe only conditional rows inside an already mounted form. Initial panel
// content, listbox options and changes to text nodes keep their own behaviour.
const rows = [
  ".mc-repeat-block > *",
  ".drawer-body > :is(.check,.choices,h3,small,.secondary,.text-button,p)",
  ".editor-toggle ~ :is(.editor-grid,.editor-flags)", ".student-tag-form",
  ".note-form > :is(label,div)", ".detail-panel > textarea",
  ".custom-fields", ".finance-extras", ".finance-method", ".finance-payer",
  ".finance-receipt", ".finance-refund", ".finance-more", ".finance-meta > label",
  ".service-editor fieldset", "[data-field-reveal]", ".uk-field.uk-enter",
  ".uk-service.uk-enter", "input.uk-chip-input",
].join(",");

export function observeFields(root: HTMLElement | null) {
  if (!root) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const observer = new MutationObserver(records => {
    if (reduced.matches || !root.isConnected) return;
    const added = new Set<HTMLElement>();
    for (const record of records) {
      const nodes = record.type === "attributes" ? [record.target] : record.addedNodes;
      for (const node of nodes) {
        if (node instanceof HTMLElement && node.matches(rows) && root.contains(node)) added.add(node);
      }
    }
    if (!added.size) return;
    const tokens = getComputedStyle(root);
    const duration = parseFloat(tokens.getPropertyValue("--dur-screen")) || 420;
    const easing = tokens.getPropertyValue("--ease-in-out").trim() || "ease-out";
    // Read natural sizes before changing any row. Keep the final layout fluid.
    const animations = [];
    for (const node of added) {
      if (!node.offsetHeight || typeof node.animate !== "function") continue;
      const parent = node.parentElement!;
      const style = getComputedStyle(node);
      const layout = getComputedStyle(parent);
      const gap = parseFloat(layout.rowGap) || 0;
      const from: Keyframe = { opacity: 0, translate: "0 -2px" };
      const to: Keyframe = { opacity: 1, translate: "0 0" };
      // Inline controls and replacements already have space reserved.
      if (!node.matches("input,textarea,.finance-meta > label,.uk-field.uk-enter") &&
          (layout.display === "grid" || layout.flexDirection === "column")) {
        Object.assign(from, { height: "0px", minHeight: 0, paddingBlock: "0px",
          marginBlockStart: -gap + "px", overflow: "clip" });
        Object.assign(to, { height: style.height, minHeight: 0,
          paddingBlock: style.paddingBlock, marginBlockStart: style.marginBlockStart, overflow: "clip" });
      }
      animations.push({node, from, to});
    }
    for (const {node, from, to} of animations) {
      node.animate([from, to], { duration, easing });
    }
  });
  observer.observe(root, { childList: true, subtree: true, attributeFilter: ["hidden","data-collapsed"] });
  return () => observer.disconnect();
}
