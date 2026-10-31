const numbers = Array.from({ length: 10 }, (_, index) => index);
const storageKey = "aprender-los-numeros.selection.v1";
const fonts = [
  'Arial, Helvetica, sans-serif',
  'Georgia, "Times New Roman", serif',
  '"Courier New", Courier, monospace',
  '"Times New Roman", Times, serif',
  'Verdana, Geneva, sans-serif',
];

const numberButton = document.querySelector("#numberButton");
const numberDisplay = document.querySelector("#number");
const menuButton = document.querySelector("#menuButton");
const numberMenu = document.querySelector("#numberMenu");
const numberOptions = document.querySelector("#numberOptions");
const allButton = document.querySelector("#allButton");
const closeButton = document.querySelector("#closeButton");
const selectionNote = document.querySelector("#selectionNote");

function readSelection() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved)) {
      const valid = numbers.filter((number) => saved.includes(number));
      if (valid.length >= 2) return valid;
    }
  } catch { /* La web también funciona si el navegador bloquea el almacenamiento. */ }
  return [...numbers];
}

let selectedNumbers = readSelection();
let currentNumber = null;
let currentFont = -1;
let numberQueue = [];

function shuffle(values) {
  const shuffled = [...values];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[randomIndex]] = [shuffled[randomIndex], shuffled[index]];
  }
  return shuffled;
}

function showRandomNumber() {
  if (numberQueue.length === 0) {
    // Mismo mecanismo que aprender-colores: barajar los pendientes,
    // excluyendo el número actual al comenzar una nueva cola.
    numberQueue = shuffle(selectedNumbers.filter((number) => number !== currentNumber));
  }
  currentNumber = numberQueue.shift();
  const availableFonts = fonts.map((_, index) => index).filter((index) => index !== currentFont);
  currentFont = availableFonts[Math.floor(Math.random() * availableFonts.length)];
  numberDisplay.style.fontFamily = fonts[currentFont];
  numberDisplay.textContent = currentNumber;
}

function updateSelection(nextSelection) {
  selectedNumbers = nextSelection;
  numberQueue = [];
  try { localStorage.setItem(storageKey, JSON.stringify(selectedNumbers)); } catch { /* Opcional. */ }
  if (!selectedNumbers.includes(currentNumber)) showRandomNumber();
  updateOptions();
}

function updateOptions() {
  numberOptions.querySelectorAll("input").forEach((input) => {
    input.checked = selectedNumbers.includes(Number(input.value));
  });
  allButton.disabled = selectedNumbers.length === numbers.length;
  selectionNote.textContent = "Selecciona al menos dos.";
}

numbers.forEach((number) => {
  const option = document.createElement("label");
  option.className = "number-option";
  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.value = number;
  checkbox.setAttribute("aria-label", `Número ${number}`);
  const label = document.createElement("span");
  label.textContent = number;
  checkbox.addEventListener("change", () => {
    if (!checkbox.checked && selectedNumbers.length <= 2) {
      checkbox.checked = true;
      selectionNote.textContent = "Mantén al menos dos para evitar repeticiones.";
      return;
    }
    updateSelection(checkbox.checked
      ? numbers.filter((value) => value === number || selectedNumbers.includes(value))
      : selectedNumbers.filter((value) => value !== number));
  });
  option.append(checkbox, label);
  numberOptions.append(option);
});

function setMenuOpen(open, restoreFocus = false) {
  numberMenu.hidden = !open;
  menuButton.setAttribute("aria-expanded", String(open));
  if (restoreFocus) menuButton.focus();
}

menuButton.addEventListener("click", () => setMenuOpen(numberMenu.hidden));
closeButton.addEventListener("click", () => setMenuOpen(false, true));
allButton.addEventListener("click", () => updateSelection([...numbers]));
numberButton.addEventListener("click", () => {
  if (!numberMenu.hidden) {
    setMenuOpen(false);
    return;
  }
  showRandomNumber();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !numberMenu.hidden) {
    setMenuOpen(false, true);
    return;
  }
  const interactiveTarget = event.target.closest("button, input, select, textarea, a, [contenteditable]");
  // Enter y espacio sobre el botón grande ya generan un clic nativo.
  if (interactiveTarget === numberButton && (event.key === " " || event.key === "Enter")) return;
  if (!numberMenu.hidden || event.repeat || event.ctrlKey || event.altKey || event.metaKey ||
      (interactiveTarget && interactiveTarget !== numberButton) ||
      (event.key.length !== 1 && event.key !== "Enter" && !event.key.startsWith("Arrow"))) return;
  event.preventDefault();
  showRandomNumber();
});

updateOptions();
showRandomNumber();
