const squares = [...document.querySelectorAll(".square")];
const status = document.querySelector("#status");
const restart = document.querySelector("#restart");

const winningLines = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

let board = Array(9).fill("");
let player = "X";
let finished = false;

function play(index) {
  if (finished || board[index]) return;

  board[index] = player;
  squares[index].textContent = player;
  squares[index].setAttribute("aria-label", `${squares[index].getAttribute("aria-label")}, ${player}`);
  squares[index].disabled = true;

  const winningLine = winningLines.find(line => line.every(i => board[i] === player));
  if (winningLine) {
    finished = true;
    status.textContent = `${player} wins!`;
    winningLine.forEach(i => squares[i].classList.add("winning"));
    squares.forEach(square => square.disabled = true);
  } else if (board.every(Boolean)) {
    finished = true;
    status.textContent = "It's a draw!";
  } else {
    player = player === "X" ? "O" : "X";
    status.textContent = `${player}'s turn`;
  }
}

function newGame() {
  board = Array(9).fill("");
  player = "X";
  finished = false;
  status.textContent = "X's turn";
  squares.forEach((square, index) => {
    square.textContent = "";
    square.disabled = false;
    square.classList.remove("winning");
    square.setAttribute("aria-label", `Row ${Math.floor(index / 3) + 1}, column ${index % 3 + 1}`);
  });
}

squares.forEach((square, index) => square.addEventListener("click", () => play(index)));
restart.addEventListener("click", newGame);
