"use strict";

// Keep the artwork in the same place across screen sizes and page loads.
const sky = document.querySelector(".stars");
function star(x, y, size, opacity, color, bright) {
  const dot = document.createElement("i");
  dot.className = bright ? "glint" : "";
  dot.style.cssText = "left:" + x + "%;top:" + y + "%;--d:" + size +
    "em;--o:" + opacity + ";--t:" + color;
  sky.append(dot);
}
for (let i = 0; i < 86; i++) {
  star(5 + (i * 37.3) % 88, 10 + (i * i * 6.31) % 83, .07 + (i % 5) * .036,
    .19 + (i % 6) / 11, ["#adfff2", "#e0e2ff", "#a695ff"][i % 3], false);
}
star(31, 54, 1.65, .95, "#7cffdf", true);
star(67, 24, 1.45, .91, "#affff0", true);
star(72, 77, 1, .87, "#bebcff", true);
star(17, 69, .95, .78, "#b6a7ff", true);
star(62, 87, 1, .72, "#77ffcd", true);

// This is a practice puzzle for the website. No accounts, saved state or network requests.
const pieces = [
  {name:"Mint corner", shape:"corner", color:"m", edge:"#54f6cf", blocks:[[0,0],[1,0],[1,1]]},
  {name:"Orange horizontal line", shape:"bar", color:"a", edge:"#ffa561", blocks:[[0,0],[0,1],[0,2]]},
  {name:"Purple square", shape:"square", color:"v", edge:"#ac8bff", blocks:[[0,0],[0,1],[1,0],[1,1]]}
];
const initial = [
  "mm....vv",
  "mm.a..vv",
  "...aaa..",
  ".cc....m",
  "cc...vmm",
  "aaa..vcc",
  "..vv.cc.",
  "mm...aaa"
].join("").split("");
const row = index => Math.floor(index / 8);
const col = index => index % 8;
const lines = [];
for (let i = 0; i < 8; i++) {
  lines.push(Array.from({length:8}, (_, j) => i * 8 + j));
  lines.push(Array.from({length:8}, (_, j) => j * 8 + i));
}
function placement(board, piece, index) {
  if (index < 0 || index > 63 || !piece) return null;
  const cells = [];
  for (const [dy, dx] of piece.blocks) {
    const target = index + dy * 8 + dx;
    if (col(index) + dx > 7 || board[target] !== ".") return null;
    cells.push(target);
  }
  return cells;
}
function play(state, index) {
  const piece = pieces[state.selected];
  const targets = placement(state.board, piece, index);
  if (!targets || state.cleared.length) return null;
  const board = state.board.slice();
  targets.forEach(i => { board[i] = piece.color; });
  const cleared = lines.filter(line => line.every(i => board[i] !== "."));
  const available = state.available.filter(i => i !== state.selected);
  const selected = available.find(p => board.some((_, i) => placement(board, pieces[p], i)));
  return {board, cleared, available, selected};
}

const byId = id => document.getElementById(id);
const demo = byId("demo");
const grid = byId("practice");
const options = byId("options");
const message = byId("message");
const undo = byId("undo-move");
const historyStack = [];
let state, drag, cursor = 0;

function hideHint() {
  grid.querySelectorAll(".hint,.error").forEach(el => el.classList.remove("hint","error"));
}
function hint(index) {
  hideHint();
  if (state.cleared.length || index < 0 || state.selected == null) return;
  const piece = pieces[state.selected];
  const targets = placement(state.board, piece, index);
  if (!targets) {
    cells[index].classList.add("error");
    return;
  }
  grid.style.setProperty("--edge", piece.edge);
  grid.style.setProperty("--shade", piece.edge + "55");
  targets.forEach(i => cells[i].classList.add("hint"));
}
function draw() {
  const won = state.cleared.length > 0;
  const cleared = state.cleared.flat();
  cells.forEach((button, i) => {
    const empty = state.board[i] === ".";
    button.className = cleared.includes(i) ? "cleared" : empty ? "" : state.board[i];
    button.setAttribute("aria-label", "Row " + (row(i)+1) + ", column " + (col(i)+1) +
      (cleared.includes(i) ? ", cleared" : empty ? ", empty" : ", filled"));
    button.setAttribute("aria-disabled", String(won || !empty));
  });
  choices.forEach((button, i) => {
    button.setAttribute("aria-pressed", String(!won && state.selected === i));
    button.setAttribute("aria-disabled", String(won || !state.available.includes(i)));
  });
  undo.disabled = !historyStack.length;
  byId("demo-title").textContent = won ? "Puzzle complete!" : "Clear one line";
  byId("demo-help").textContent = won ? "You found a fit. Try another solution or explore 500 levels in Bloom." :
    "Pick a piece and tap where its top left block goes, or drag it onto the board.";
  if (won) message.textContent = state.cleared.length > 1 ? "Two lines at once!" : "Nice move! You cleared a line.";
  else if (state.selected == null) message.textContent = "No moves left. Undo or restart to try again.";
  else message.textContent = pieces[state.selected].name + " selected";
}
function start() {
  historyStack.length = 0;
  drag = null;
  state = {board:initial, selected:0, available:[0,1,2], cleared:[]};
  draw();
}
function place(index) {
  if (state.cleared.length || state.selected == null) return;
  const next = play(state, index);
  if (!next) {
    message.textContent = "That piece won’t fit there. Try an open space.";
    return;
  }
  historyStack.push(state);
  state = next;
  draw();
}
function select(i) {
  if (state.cleared.length || !state.available.includes(i)) return false;
  state.selected = i;
  draw();
  return true;
}
const cells = initial.map((_, i) => {
  const button = document.createElement("button");
  button.type = "button";
  button.tabIndex = i ? -1 : 0;
  button.addEventListener("click", () => place(i));
  button.addEventListener("pointerenter", e => {
    if (e.pointerType === "mouse" && !drag) hint(i);
  });
  button.addEventListener("focus", () => {
    cells[cursor].tabIndex = -1;
    cursor = i;
    button.tabIndex = 0;
    if (button.matches(":focus-visible")) hint(i);
  });
  grid.append(button);
  return button;
});
grid.addEventListener("keydown", e => {
  const delta = {ArrowUp:-8,ArrowDown:8,ArrowLeft:-1,ArrowRight:1}[e.key];
  if (!delta) return;
  e.preventDefault();
  const next = cursor + delta;
  if (cells[next] && (Math.abs(delta) === 8 || row(next) === row(cursor))) cells[next].focus();
});
grid.addEventListener("pointerleave", hideHint);
grid.addEventListener("focusout", hideHint);

function pointerIndex(e) {
  const rect = grid.getBoundingClientRect();
  const x = Math.floor((e.clientX - rect.left) * 8 / rect.width);
  const y = Math.floor((e.clientY - rect.top) * 8 / rect.height);
  return x < 0 || x > 7 || y < 0 || y > 7 ? -1 : y * 8 + x;
}
const choices = pieces.map((piece, i) => {
  const button = document.createElement("button");
  button.type = "button";
  button.setAttribute("aria-label", piece.name);
  const shape = document.createElement("i");
  shape.className = "shape " + piece.shape + " " + piece.color;
  button.append(shape);
  options.append(button);
  button.addEventListener("click", e => {
    if (e.detail === 0 && select(i)) cells[cursor].focus();
  });
  button.addEventListener("pointerdown", e => {
    if (!e.isPrimary || e.button !== 0 || !select(i)) return;
    drag = e.pointerId;
    button.setPointerCapture(e.pointerId);
  });
  button.addEventListener("pointermove", e => {
    if (drag === e.pointerId) hint(pointerIndex(e));
  });
  button.addEventListener("pointerup", e => {
    if (drag !== e.pointerId) return;
    drag = null;
    hideHint();
    const index = pointerIndex(e);
    if (index >= 0) place(index);
  });
  button.addEventListener("lostpointercapture", () => { drag = null; hideHint(); });
  return button;
});
undo.addEventListener("click", () => {
  if (historyStack.length) { state = historyStack.pop(); draw(); }
});
byId("reset").addEventListener("click", start);
byId("dismiss").addEventListener("click", () => demo.close());
demo.addEventListener("click", e => {
  if (e.target !== demo) return;
  const rect = demo.getBoundingClientRect();
  if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) demo.close();
});
if (typeof demo.showModal === "function") {
  document.querySelectorAll("[data-open]").forEach(button => {
    button.hidden = false;
    button.addEventListener("click", () => { start(); demo.showModal(); });
  });
}
