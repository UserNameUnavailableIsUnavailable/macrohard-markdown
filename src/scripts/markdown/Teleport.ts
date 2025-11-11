// source (typically a div): teleport-source-id
// destination (typically a td): teleport-destination-id
// move source element into destination element
export default function resolveTeleport() {
  document.querySelectorAll('[id^="teleport-source-"]').forEach(sourceElem => {
    const id = sourceElem.id.replace('teleport-source-', '');
    const destElem = document.getElementById(`teleport-destination-${id}`);
    if (destElem) {
      destElem.appendChild(sourceElem);
    }
  });
}
