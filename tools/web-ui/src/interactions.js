const fallbackMenu = document.querySelector("details.ct-services");
if (
  fallbackMenu &&
  typeof HTMLDialogElement !== "undefined" &&
  HTMLDialogElement.prototype.showModal
) {
  const panel = fallbackMenu.querySelector(".ct-panel"),
    summary = fallbackMenu.querySelector("summary"),
    close = panel.querySelector(".ct-close");
  const dialog = document.createElement("dialog"),
    trigger = document.createElement("button");
  dialog.id = "ct-navigation";
  dialog.className = "ct-dialog";
  dialog.setAttribute("aria-labelledby", "ct-menu-title");
  trigger.type = "button";
  trigger.className = "ct-toggle";
  trigger.setAttribute("aria-haspopup", "dialog");
  trigger.setAttribute("aria-controls", dialog.id);
  trigger.setAttribute("aria-expanded", "false");
  trigger.append(...summary.childNodes);
  dialog.append(panel);
  document.body.append(dialog);
  fallbackMenu.replaceWith(trigger);
  close.hidden = false;
  trigger.addEventListener("click", () => {
    dialog.showModal();
    trigger.setAttribute("aria-expanded", "true");
    document.documentElement.classList.add("ct-menu-open");
    close.focus();
  });
  close.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (e) => {
    if (e.target instanceof Element && e.target.closest("a")) {
      dialog.close();
      return;
    }
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      dialog.close();
  });
  dialog.addEventListener("close", () => {
    document.documentElement.classList.remove("ct-menu-open");
    trigger.setAttribute("aria-expanded", "false");
    if (
      !dialog.open &&
      (document.activeElement === document.body ||
        dialog.contains(document.activeElement))
    )
      trigger.focus();
  });
  window.addEventListener("pagehide", () => {
    if (dialog.open) dialog.close();
  });
}
document.addEventListener("click", async (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const button = target.closest("button.ct-copy");
  if (!button) return;
  const value = button.previousElementSibling?.textContent?.trim();
  if (!value) return;
  const feedback = button.nextElementSibling,
    english = document.documentElement.lang.startsWith("en");
  try {
    await navigator.clipboard.writeText(value);
    feedback.textContent = english ? "Copied" : "تم النسخ";
  } catch {
    const range = document.createRange();
    range.selectNodeContents(button.previousElementSibling);
    const sel = getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
    feedback.textContent = english ? "Select and copy" : "حدّد النص لنسخه";
  }
});
const result = document.getElementById("result"),
  template = document.getElementById("ct-copy-template");
if (result && template) {
  const addCopy = () => {
    const title = result.querySelector(".resultkey");
    if (title && !title.nextElementSibling?.classList.contains("ct-copy"))
      title.after(template.content.cloneNode(true));
  };
  addCopy();
  new MutationObserver(addCopy).observe(result, { childList: true });
}
