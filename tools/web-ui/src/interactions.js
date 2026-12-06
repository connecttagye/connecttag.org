const openMenus = () => document.querySelectorAll("details.ct-services[open]");
document.addEventListener("click", async (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  for (const menu of openMenus()) if (!menu.contains(target)) menu.open = false;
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
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape")
    for (const menu of openMenus()) {
      menu.open = false;
      menu.querySelector("summary")?.focus();
    }
});
document.addEventListener("focusin", (e) => {
  for (const m of openMenus()) if (!m.contains(e.target)) m.open = false;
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
