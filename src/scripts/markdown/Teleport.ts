// <element data-teleport-to="elsewhere" />
// will be moved to <container id="elsewhere"></container>
export default function resolveTeleport() {
  document.querySelectorAll<HTMLElement>('[data-teleport-to]').forEach(el => {
    const targetId = el.getAttribute('data-teleport-to');
    if (targetId) {
      const target = document.getElementById(targetId);
      if (target) {
        target.appendChild(el);
        el.removeAttribute('data-teleport-to');
      } else {
        console.warn(`Teleport target with id "${targetId}" not found.`);
      }
    }
  });
}
