// --- Global State ---
let currentUser = "";
let gameState = ["", "", "", "", "", "", "", "", ""];
let gameActive = true;
let stats = { wins: 0, losses: 0, draws: 0 };
let myChart;

const winConditions = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
    [0, 3, 6], [1, 4, 7], [2, 5, 8], // Cols
    [0, 4, 8], [2, 4, 6]             // Diagonals
];

const scores = { O: 10, X: -10, draw: 0 };

// --- Login & Session Management ---
function login() {
    const input = document.getElementById('username-input');
    if (input.value.trim() === "") return alert("Please enter your name!");
    
    currentUser = input.value.trim();
    document.getElementById('display-name').innerText = currentUser;
    document.getElementById('login-screen').classList.add('hidden');
    document.getElementById('game-screen').classList.remove('hidden');
    
    // Load existing stats for this specific user
    loadStats();
    initChart();
}

function logout() {
    location.reload(); 
}

// --- Core Game Logic ---
const cells = document.querySelectorAll('.cell');
const statusText = document.getElementById('status-text');

cells.forEach(cell => cell.addEventListener('click', handleCellClick));

function handleCellClick(e) {
    const index = e.target.getAttribute('data-index');

    if (gameState[index] !== "" || !gameActive) return;

    makeMove(index, "X");
    
    if (gameActive) {
        statusText.innerText = "System is thinking...";
        // Small delay to make it feel like the AI is "calculating"
        setTimeout(systemMove, 400);
    }
}

function makeMove(index, player) {
    gameState[index] = player;
    cells[index].innerText = player;
    cells[index].classList.add(player.toLowerCase());
    checkResult();
}

// --- AI Difficulty Brain ---
function systemMove() {
    if (!gameActive) return;

    const difficulty = document.getElementById('difficulty').value;
    let move;

    if (difficulty === "easy") {
        move = getRandomMove();
    } else if (difficulty === "medium") {
        // 50% chance of making the perfect move, 50% chance of random
        move = Math.random() > 0.5 ? getBestMove() : getRandomMove();
    } else {
        move = getBestMove(); // Hard Mode: Minimax
    }

    if (move !== null && move !== undefined) {
        makeMove(move, "O");
        if (gameActive) statusText.innerText = "Your Turn (X)";
    }
}

function getRandomMove() {
    let emptyCells = gameState.map((val, idx) => val === "" ? idx : null).filter(val => val !== null);
    return emptyCells[Math.floor(Math.random() * emptyCells.length)];
}

function getBestMove() {
    let bestScore = -Infinity;
    let move;
    for (let i = 0; i < 9; i++) {
        if (gameState[i] === "") {
            gameState[i] = "O";
            let score = minimax(gameState, 0, false);
            gameState[i] = "";
            if (score > bestScore) {
                bestScore = score;
                move = i;
            }
        }
    }
    return move;
}

// --- Minimax Algorithm ---
function minimax(board, depth, isMaximizing) {
    let result = checkWinnerRaw();
    if (result !== null) return scores[result];

    if (isMaximizing) {
        let bestScore = -Infinity;
        for (let i = 0; i < 9; i++) {
            if (board[i] === "") {
                board[i] = "O";
                let score = minimax(board, depth + 1, false);
                board[i] = "";
                bestScore = Math.max(score, bestScore);
            }
        }
        return bestScore;
    } else {
        let bestScore = Infinity;
        for (let i = 0; i < 9; i++) {
            if (board[i] === "") {
                board[i] = "X";
                let score = minimax(board, depth + 1, true);
                board[i] = "";
                bestScore = Math.min(score, bestScore);
            }
        }
        return bestScore;
    }
}

// --- Result & Stats ---
function checkResult() {
    let result = checkWinnerRaw();

    if (result) {
        if (result === "draw") {
            statusText.innerText = "It's a Draw!";
            stats.draws++;
        } else {
            statusText.innerText = result === "X" ? "You Won!" : "System Won!";
            result === "X" ? stats.wins++ : stats.losses++;
        }
        gameActive = false;
        updateStats();
    }
}

function checkWinnerRaw() {
    for (let condition of winConditions) {
        let [a, b, c] = [gameState[condition[0]], gameState[condition[1]], gameState[condition[2]]];
        if (a !== "" && a === b && b === c) return a;
    }
    if (!gameState.includes("")) return "draw";
    return null;
}

function resetGame() {
    gameState = ["", "", "", "", "", "", "", "", ""];
    gameActive = true;
    statusText.innerText = "Your Turn (X)";
    cells.forEach(cell => {
        cell.innerText = "";
        cell.classList.remove('x', 'o');
    });
}

// --- Data Visualization & Storage ---
function initChart() {
    const ctx = document.getElementById('statsChart').getContext('2d');
    if (myChart) myChart.destroy(); // Clear old chart if user logouts/logins
    
    myChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Wins', 'Losses', 'Draws'],
            datasets: [{
                data: [stats.wins, stats.losses, stats.draws],
                backgroundColor: ['#4ade80', '#f87171', '#94a3b8'],
                borderWidth: 0
            }]
        },
        options: { 
            responsive: true, 
            maintainAspectRatio: false,
            plugins: { legend: { labels: { color: '#f8fafc' } } }
        }
    });
}

function updateStats() {
    // Update UI text
    document.getElementById('stat-wins').innerText = stats.wins;
    document.getElementById('stat-losses').innerText = stats.losses;
    document.getElementById('stat-draws').innerText = stats.draws;

    // Update Chart
    myChart.data.datasets[0].data = [stats.wins, stats.losses, stats.draws];
    myChart.update();

    // Persist to LocalStorage
    localStorage.setItem(`ttt_stats_${currentUser}`, JSON.stringify(stats));
}

function loadStats() {
    const saved = localStorage.getItem(`ttt_stats_${currentUser}`);
    if (saved) {
        stats = JSON.parse(saved);
        document.getElementById('stat-wins').innerText = stats.wins;
        document.getElementById('stat-losses').innerText = stats.losses;
        document.getElementById('stat-draws').innerText = stats.draws;
    } else {
        stats = { wins: 0, losses: 0, draws: 0 };
    }
}