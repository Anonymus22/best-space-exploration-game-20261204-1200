// Keyboard and mouse input: WASD or arrows thrust, SPACE (or mouse hold) scans,
// E samples a charted site, ENTER confirms, P pauses, R restarts, M mutes.
// The module keeps the raw key set and hands the game one order per frame.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;
export const ACTION_MUTE = 8;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let mouseX = 0;
  let mouseY = 0;
  let mouseDown = false;
  let mouseClicked = false;

  function keyName(event) {
    // Lower-case every key so 'Enter', 'Escape' and 'ArrowUp' match the
    // lowercase names the game checks ('enter', 'escape', 'arrowup').
    return event.key.toLowerCase();
  }

  function onKeyDown(event) {
    const key = keyName(event);
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
    if (event.repeat) return;
    keys.add(key);
    if (key === 'enter' || key === ' ') actions |= ACTION_CONFIRM;
    if (key === 'p' || key === 'escape') actions |= ACTION_PAUSE;
    if (key === 'r') actions |= ACTION_RESTART;
    if (key === 'm') actions |= ACTION_MUTE;
  }

  function onKeyUp(event) {
    keys.delete(keyName(event));
  }

  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouseX = event.clientX - rect.left;
    mouseY = event.clientY - rect.top;
  }

  function onMouseDown(event) {
    onMouseMove(event);
    mouseDown = true;
    mouseClicked = true;
  }

  function onMouseUp() {
    mouseDown = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);

  // Thrust direction from the keys held this frame, as a unit-ish vector.
  function direction() {
    let x = 0;
    let y = 0;
    if (keys.has('a') || keys.has('arrowleft')) x -= 1;
    if (keys.has('d') || keys.has('arrowright')) x += 1;
    if (keys.has('w') || keys.has('arrowup')) y -= 1;
    if (keys.has('s') || keys.has('arrowdown')) y += 1;
    return { x, y };
  }

  function scanHeld() {
    return keys.has(' ') || mouseDown;
  }

  function samplePressed() {
    const pressed = keys.has('e');
    if (pressed) keys.delete('e');
    return pressed;
  }

  // One-shot actions since the last call; mouseClicked is the confirm click.
  function takeActions() {
    const out = actions | (mouseClicked ? ACTION_CONFIRM : 0);
    actions = 0;
    mouseClicked = false;
    return out;
  }

  function mousePosition() {
    return { x: mouseX, y: mouseY };
  }

  return { direction, scanHeld, samplePressed, takeActions, mousePosition };
}
