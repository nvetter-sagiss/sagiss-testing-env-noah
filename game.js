"use strict";
const $ = selector => document.querySelector(selector);
const boardEl = $("#board"), statusEl = $("#status"), hintEl = $("#hint");
const modeEl = $("#mode"), opponentEl = $("#opponent"), turnDot = $("#turn-dot");
const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
let mode = "classic", opponent = "human", cells = [], owners = [], current = "X";
let target = null, finished = false, thinking = false, pendingAI = null;
let scores = {X:0,O:0,draw:0};
function winner(items){for(const line of LINES){const [a,b,c]=line;if(items[a] && items[a] !== "D" && items[a] === items[b] && items[a] === items[c])return {mark:items[a],line};}return null;}
function availableBoards(){return Array.from({length:9},(_,i)=>i).filter(i=>!owners[i]);}
function allowedBoards(){if(mode === "classic")return [0];return target !== null && !owners[target] ? [target] : availableBoards();}
function moves(){if(mode === "classic")return cells.map((v,i)=>!v?i:null).filter(v=>v!==null);return allowedBoards().flatMap(b=>Array.from({length:9},(_,i)=>b*9+i).filter(i=>!cells[i]));}
function labelFor(index){const b=Math.floor(index/9),c=index%9;return mode === "classic" ? `Row ${Math.floor(index/3)+1}, column ${index%3+1}` : `Board ${b+1}, row ${Math.floor(c/3)+1}, column ${c%3+1}`;}
function render(){boardEl.innerHTML="";boardEl.className=`board ${mode}`;const allowed=allowedBoards();
 if(mode === "classic"){for(let i=0;i<9;i++)boardEl.append(makeCell(i,allowed));}
 else for(let b=0;b<9;b++){const mini=document.createElement("div");mini.className="mini";if(allowed.includes(b)&&!finished)mini.classList.add("active");if(owners[b]==="X"||owners[b]==="O")mini.classList.add(`claimed-${owners[b].toLowerCase()}`);
 for(let c=0;c<9;c++)mini.append(makeCell(b*9+c,allowed));if(owners[b]==="X"||owners[b]==="O"){const overlay=document.createElement("div");overlay.className=`mini-overlay ${owners[b].toLowerCase()}`;overlay.textContent=owners[b];mini.append(overlay);}boardEl.append(mini);}
 turnDot.classList.toggle("o",current==="O");$("#x-label").textContent="X · Player 1";$("#o-label").textContent=opponent==="human"?"O · Player 2":"O · Computer";
 $("#x-score").textContent=scores.X;$("#o-score").textContent=scores.O;$("#draw-score").textContent=scores.draw;
}
function makeCell(index,allowed){const btn=document.createElement("button");btn.type="button";btn.className="cell";btn.textContent=cells[index];if(cells[index])btn.classList.add(cells[index].toLowerCase());btn.setAttribute("aria-label",`${labelFor(index)}${cells[index]?`, ${cells[index]}`:""}`);const boardIndex=mode==="classic"?0:Math.floor(index/9);btn.disabled=finished||thinking||!!cells[index]||!allowed.includes(boardIndex);btn.addEventListener("click",()=>play(index));return btn;}
function end(mark,line){finished=true;thinking=false;if(mark==="D"){scores.draw++;statusEl.textContent="It's a draw!";hintEl.textContent="No winner this time. Ready for a rematch?";}else{scores[mark]++;statusEl.textContent=`${mark} wins!`;hintEl.textContent="Nice game! Hit Play again for another round.";}render();if(line){if(mode==="classic")line.forEach(i=>boardEl.children[i].classList.add("win"));else line.forEach(i=>boardEl.children[i].classList.add("won-line"));}}
function play(index){if(finished||thinking||!moves().includes(index))return;cells[index]=current;
 if(mode==="classic"){const w=winner(cells);if(w){end(w.mark,w.line);return;}if(cells.every(Boolean)){end("D");return;}}
 else{const b=Math.floor(index/9),c=index%9;const local=cells.slice(b*9,b*9+9);const w=winner(local);if(w)owners[b]=w.mark;else if(local.every(Boolean))owners[b]="D";
 const overall=winner(owners);if(overall){end(overall.mark,overall.line);return;}if(owners.every(Boolean)){end("D");return;}target=owners[c]?null:c;}
 current=current==="X"?"O":"X";updateTurn();render();if(opponent!=="human"&&current==="O")queueAI();}
function updateTurn(){statusEl.textContent=thinking?"Computer is thinking…":`${current}'s turn`;if(mode==="classic")hintEl.textContent="Get three in a row to win.";else if(target!==null&&!owners[target])hintEl.textContent=`Play in highlighted board ${target+1}. Your move determines your opponent's next board.`;else hintEl.textContent="Free move! Choose any highlighted unfinished board.";}
function queueAI(){thinking=true;updateTurn();render();pendingAI=setTimeout(()=>{pendingAI=null;thinking=false;const choice=opponent==="hard"?hardMove():randomMove();if(choice!==null)play(choice);},420);}
function randomMove(){const legal=moves();return legal.length?legal[Math.floor(Math.random()*legal.length)]:null;}
function evaluateClassic(state,turn){const w=winner(state);if(w)return w.mark==="O"?10:-10;if(state.every(Boolean))return 0;let best=turn==="O"?-Infinity:Infinity;for(let i=0;i<9;i++)if(!state[i]){state[i]=turn;const val=evaluateClassic(state,turn==="O"?"X":"O");state[i]="";best=turn==="O"?Math.max(best,val):Math.min(best,val);}return best;}
function hardMove(){const legal=moves();if(!legal.length)return null;
 if(mode==="classic"){let best=-Infinity,choices=[];for(const i of legal){cells[i]="O";const value=evaluateClassic(cells,"X");cells[i]="";if(value>best){best=value;choices=[i];}else if(value===best)choices.push(i);}return choices[Math.floor(Math.random()*choices.length)];}
 // Ultimate uses a tactical heuristic, not a full-game solver.
 let best=-Infinity,choices=[];for(const i of legal){const b=Math.floor(i/9),c=i%9;const local=cells.slice(b*9,b*9+9);local[c]="O";let value=Math.random()*.2;
 if(winner(local)?.mark==="O")value+=120;
 if(c===4)value+=5;else if([0,2,6,8].includes(c))value+=2;
 const opponentThreat=Array.from({length:9},(_,j)=>j).some(j=>{if(local[j])return false;local[j]="X";const win=winner(local)?.mark==="X";local[j]="";return win;});if(opponentThreat)value-=35;
 const before=cells.slice(b*9,b*9+9);const immediateBlock=Array.from({length:9},(_,j)=>j).some(j=>{if(before[j])return false;before[j]="X";const win=winner(before)?.mark==="X";before[j]="";return win;});if(immediateBlock)value+=55;
 if(winner(local)?.mark==="O"){const nextOwners=owners.slice();nextOwners[b]="O";if(winner(nextOwners)?.mark==="O")value+=10000;}
 // Avoid sending the opponent to a board where they can immediately win.
 if(!owners[c]&&c!==b){const dest=cells.slice(c*9,c*9+9);const threat=Array.from({length:9},(_,j)=>j).some(j=>{if(dest[j])return false;dest[j]="X";const win=winner(dest)?.mark==="X";dest[j]="";return win;});if(threat)value-=22;}
 if(value>best){best=value;choices=[i];}else if(value===best)choices.push(i);}
 return choices[Math.floor(Math.random()*choices.length)];}
function newRound(){if(pendingAI!==null){clearTimeout(pendingAI);pendingAI=null;}mode=modeEl.value;opponent=opponentEl.value;cells=Array(mode==="classic"?9:81).fill("");owners=Array(9).fill("");current="X";target=null;finished=false;thinking=false;updateTurn();render();}
function changeSettings(){scores={X:0,O:0,draw:0};newRound();}
modeEl.addEventListener("change",changeSettings);opponentEl.addEventListener("change",changeSettings);
$("#restart").addEventListener("click",newRound);$("#new-round").addEventListener("click",newRound);
$("#reset-scores").addEventListener("click",()=>{scores={X:0,O:0,draw:0};render();});
newRound();
