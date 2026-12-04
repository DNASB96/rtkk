/**
 * content.js
 * Injected into every page. Displays the RTK keyword of the kanji
 * under the mouse cursor in a small tooltip.
 */

// Create one tooltip to reuse for every hover.
const tooltip = document.createElement("div");
tooltip.id = "rtkk-tooltip";

const titleLine = document.createElement("div");
titleLine.className = "rtkk-title";
const mnemonicLine = document.createElement("div");
mnemonicLine.className = "rtkk-mnemonic";

tooltip.append(titleLine, mnemonicLine);
document.body.appendChild(tooltip);

/**
 * Finds the character displayed at a given point of the viewport.
 *
 * @param {number} x - Horizontal position, in viewport coordinates.
 * @param {number} y - Vertical position, in viewport coordinates.
 * @returns {string|null} The character under the point, or null if the
 *   point isn't over a character of a text node.
 */
function getCharAt(x, y) {
  // Gives the caret position nearest to the point. It is only an
  // approximation: it does not tell us if the point is ON a character.
  const pos = document.caretPositionFromPoint(x, y);
  if (!pos || pos.offsetNode.nodeType !== Node.TEXT_NODE) return null;

  const node = pos.offsetNode;
  const text = node.textContent;

  // The caret is between two characters, so the hovered one is either
  // right after it (offset) or right before it (offset - 1).
  for (const i of [pos.offset, pos.offset - 1]) {
    // Skip candidates outside the text (caret at the very start or end).
    if (i < 0 || i >= text.length) continue;

    // Select just this character to ask the browser where it is drawn.
    const range = document.createRange();
    range.setStart(node, i);
    range.setEnd(node, i + 1);
    const rect = range.getBoundingClientRect();

    // Accept the candidate only if the point is really inside it. Without
    // this, empty space after the last character would match it too.
    if (x >= rect.left && x <= rect.right &&
        y >= rect.top && y <= rect.bottom) {
      return text[i];
    }
  }
  return null;
}

// True while a frame callback is scheduled. Used to throttle mousemove,
// which can fire more often than the screen refreshes.
let pending = false;

document.addEventListener("mousemove", (event) => {
  if (pending) return;
  pending = true;

  requestAnimationFrame(() => {
    pending = false;

    const char = getCharAt(event.clientX, event.clientY);
    // `char &&` avoids a dictionary lookup when there is no character.
    const entry = char && RTK_KEYWORDS[char];

    if (entry) {
      titleLine.textContent = `${char} : ${entry.keyword}`;

      // Show the mnemonic line only if this kanji has one.
      mnemonicLine.textContent = entry.mnemonic || "";
      mnemonicLine.style.display = entry.mnemonic ? "block" : "none";

      tooltip.style.left = `${event.clientX + 12}px`;
      tooltip.style.top = `${event.clientY + 16}px`;
      tooltip.style.display = "block";
    } else {
      tooltip.style.display = "none";
    }
  });
});