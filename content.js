/**
 * content.js
 * Injected into every page. Displays the RTK keyword of the kanji
 * under the mouse cursor in a small tooltip.
 */

// Offsets (in px) so the tooltip doesn't sit under the cursor
// and hide the kanji being read.
const OFFSET_X = 12;
const OFFSET_Y = 16;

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

// Minimum distance (px) kept between the tooltip and the window edges.
const EDGE_MARGIN = 8;

/**
 * Places the tooltip near the cursor, flipping it to the left and/or above
 * the cursor when it would otherwise overflow the viewport.
 * The tooltip must already contain its final text.
 *
 * @param {number} x - Cursor horizontal position (viewport coordinates).
 * @param {number} y - Cursor vertical position (viewport coordinates).
 */
function positionTooltip(x, y) {
  // Move to the top-left corner first: at the previous position, the
  // browser could squeeze the tooltip against the right edge and wrap
  // its text, giving us a wrong size.
  tooltip.style.left = "0px";
  tooltip.style.top = "0px";
  tooltip.style.display = "block"; // a hidden element has no size

  const width = tooltip.offsetWidth;
  const height = tooltip.offsetHeight;

  // clientWidth/clientHeight exclude the scrollbars, unlike innerWidth/Height.
  const maxX = document.documentElement.clientWidth - EDGE_MARGIN;
  const maxY = document.documentElement.clientHeight - EDGE_MARGIN;

  // Default: right of and below the cursor.
  let left = x + OFFSET_X;
  let top = y + OFFSET_Y;

  // Flip to the left of the cursor if it would cross the right edge.
  if (left + width > maxX) {
    left = x - OFFSET_X - width;
  }
  // Flip above the cursor if it would cross the bottom edge.
  if (top + height > maxY) {
    top = y - OFFSET_Y - height;
  }

  // Safety net: if flipping pushed it past the top or left edge (very
  // small window, or very large tooltip), stay inside the viewport.
  left = Math.max(EDGE_MARGIN, left);
  top = Math.max(EDGE_MARGIN, top);

  tooltip.style.left = `${left}px`;
  tooltip.style.top = `${top}px`;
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

      // Content first (it determines the size), then position.
      positionTooltip(event.clientX, event.clientY);
    } else {
      tooltip.style.display = "none";
    }
  });
});