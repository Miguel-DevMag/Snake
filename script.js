// Elementos DOM
const elementosDOM = {
    canvas: document.getElementById("gameCanvas"),
    ctx: null, // Inicializado logo abaixo de forma segura
    
    // Pontuação
    scoreElement: document.getElementById("score"),
    applesElement: document.getElementById("apples"),
    recordElement: document.getElementById("record"),
    levelElement: document.getElementById("level"),
    
    // Conquistas
    achievementElement: document.getElementById("achievement"),
    progressBar: document.getElementById("progressBar"),
    
    // Modais
    startModal: document.getElementById("startModal"),
    gameOverModal: document.getElementById("gameOverModal"),
    victoryModal: document.getElementById("victoryModal"),
    finalScoreElement: document.getElementById("finalScore"),
    
    // Botões
    startButton: document.getElementById("startButton"),
    restartButton: document.getElementById("restartButton"),
    victoryRestartButton: document.getElementById("victoryRestartButton"),
    controlButtons: document.querySelectorAll(".control-button")
};

// Segurança: Atribui o contexto correto ao CTX
if (elementosDOM.canvas) {
    elementosDOM.ctx = elementosDOM.canvas.getContext("2d");
}

// Configurações Globais
const CONFIG = {
    CELL_SIZE: 24,
    INITIAL_SPEED: 150,
    MIN_SPEED: 40,
    SPEED_DECREASE_PER_LEVEL: 15,
    POINTS_PER_APPLE: 10,
    APPLES_PER_LEVEL: 10,
    STORAGE_KEY: "snakeRecord"
};

// Dimensões da Grade
let gameConfig = {
    COLS: 25,
    ROWS: 12
};

function initializeGameConfig() {
    if (elementosDOM.canvas) {
        gameConfig.COLS = Math.floor(elementosDOM.canvas.width / CONFIG.CELL_SIZE);
        gameConfig.ROWS = Math.floor(elementosDOM.canvas.height / CONFIG.CELL_SIZE);
    }
}

// Estado Dinâmico do Jogo
const gameState = {
    isRunning: false,
    gameInterval: null,
    currentSpeed: CONFIG.INITIAL_SPEED,
    
    score: 0,
    applesEaten: 0,
    currentLevel: 1,
    personalRecord: parseInt(localStorage.getItem(CONFIG.STORAGE_KEY)) || 0,
    
    currentDirection: "RIGHT",
    nextDirection: "RIGHT",
    
    snake: [],
    apple: { x: 0, y: 0 },
    
    appleImage: new Image(),
    snakeImage: new Image()
};

gameState.appleImage.src = "img/apple.png";
gameState.snakeImage.src = "img/snake-body.png";

// Lista de Conquistas
const ACHIEVEMENTS = [
    { applesRequired: 0, name: "Iniciante", emoji: "🥚" },
    { applesRequired: 10, name: "Bronze", emoji: "🥉" },
    { applesRequired: 20, name: "Prata", emoji: "🥈" },
    { applesRequired: 30, name: "Ouro", emoji: "🥇" },
    { applesRequired: 50, name: "Diamante", emoji: "💎" },
    { applesRequired: 75, name: "Mestre", emoji: "👑" }
];

// Inicia uma nova partida do zero
function initializeGame() {
    gameState.score = 0;
    gameState.applesEaten = 0;
    gameState.currentLevel = 1;
    gameState.currentDirection = "RIGHT";
    gameState.nextDirection = "RIGHT";
    gameState.currentSpeed = CONFIG.INITIAL_SPEED;
    
    gameState.snake = [{
        x: Math.floor(gameConfig.COLS / 2),
        y: Math.floor(gameConfig.ROWS / 2)
    }];
    
    generateNewApple();
    updateGameUI();
    updateAchievementDisplay();
    closeAllModals();
    
    gameState.isRunning = true;
    startGameLoop();
}

// Controla o intervalo do loop principal
function startGameLoop() {
    clearInterval(gameState.gameInterval);
    gameState.gameInterval = setInterval(() => {
        updateGameLogic();
        renderGame();
    }, gameState.currentSpeed);
}

// Processa física de colisões e posições
function updateGameLogic() {
    if (!gameState.isRunning) return;
    
    gameState.currentDirection = gameState.nextDirection;
    const newHead = calculateNewHeadPosition();
    
    if (isHeadOutOfBounds(newHead) || isHeadCollidingWithBody(newHead)) {
        endGame();
        return;
    }
    
    gameState.snake.unshift(newHead);
    
    if (isHeadOnApple(newHead)) {
        handleAppleEaten();
    } else {
        gameState.snake.pop();
    }
    
    updateGameUI();
    
    if (gameState.applesEaten >= 75) {
        victory();
    }
}

// Move coordenadas com base na direção atual
function calculateNewHeadPosition() {
    const head = { ...gameState.snake[0] };
    switch (gameState.currentDirection) {
        case "UP":    head.y--; break;
        case "DOWN":  head.y++; break;
        case "LEFT":  head.x--; break;
        case "RIGHT": head.x++; break;
    }
    return head;
}

function isHeadOutOfBounds(head) {
    return head.x < 0 || head.y < 0 || head.x >= gameConfig.COLS || head.y >= gameConfig.ROWS;
}

function isHeadCollidingWithBody(head) {
    return gameState.snake.some(segment => segment.x === head.x && segment.y === head.y);
}

function isHeadOnApple(head) {
    return head.x === gameState.apple.x && head.y === gameState.apple.y;
}

// Sorteia posição da maçã fora do corpo da cobra
function generateNewApple() {
    let isValidPosition = false;
    while (!isValidPosition) {
        gameState.apple = {
            x: Math.floor(Math.random() * gameConfig.COLS),
            y: Math.floor(Math.random() * gameConfig.ROWS)
        };
        isValidPosition = !gameState.snake.some(segment =>
            segment.x === gameState.apple.x && segment.y === gameState.apple.y
        );
    }
}

// Evento disparado ao coletar uma maçã
function handleAppleEaten() {
    gameState.score += CONFIG.POINTS_PER_APPLE;
    gameState.applesEaten++;
    updateGameLevel();
    updateAchievementDisplay();
    generateNewApple();
}

// Sobe o nível e acelera o motor do jogo
function updateGameLevel() {
    const newLevel = Math.floor(gameState.applesEaten / CONFIG.APPLES_PER_LEVEL) + 1;
    
    if (newLevel !== gameState.currentLevel) {
        gameState.currentLevel = newLevel;
        
        const newSpeed = Math.max(
            CONFIG.MIN_SPEED,
            CONFIG.INITIAL_SPEED - (gameState.currentLevel - 1) * CONFIG.SPEED_DECREASE_PER_LEVEL
        );
        
        if (newSpeed !== gameState.currentSpeed) {
            gameState.currentSpeed = newSpeed;
            startGameLoop();
        }
    }
}

// Renderizador principal do canvas
function renderGame() {
    if (!elementosDOM.ctx || !elementosDOM.canvas) return;
    elementosDOM.ctx.clearRect(0, 0, elementosDOM.canvas.width, elementosDOM.canvas.height);
    drawApple();
    drawSnake();
}

function drawApple() {
    if (!elementosDOM.ctx) return;
    const x = gameState.apple.x * CONFIG.CELL_SIZE;
    const y = gameState.apple.y * CONFIG.CELL_SIZE;
    const pad = 0;
    
    if (gameState.appleImage.complete && gameState.appleImage.naturalWidth !== 0) {
        elementosDOM.ctx.drawImage(gameState.appleImage, x, y, CONFIG.CELL_SIZE, CONFIG.CELL_SIZE);
    } else {
        elementosDOM.ctx.fillStyle = "#ef4444";
        elementosDOM.ctx.beginPath();
        elementosDOM.ctx.arc(
            x + CONFIG.CELL_SIZE / 2, y + CONFIG.CELL_SIZE / 2,
            CONFIG.CELL_SIZE / 2 - pad, 0, Math.PI * 2
        );
        elementosDOM.ctx.fill();
    }
}

function drawSnake() {
    if (!elementosDOM.ctx) return;
    
    gameState.snake.forEach((segment, index) => {
        const x = segment.x * CONFIG.CELL_SIZE;
        const y = segment.y * CONFIG.CELL_SIZE;
        const pad = 0;
        
        elementosDOM.ctx.save();
        elementosDOM.ctx.beginPath();
        elementosDOM.ctx.arc(
            x + CONFIG.CELL_SIZE / 2, y + CONFIG.CELL_SIZE / 2,
            CONFIG.CELL_SIZE / 2, 0, Math.PI * 2
        );
        elementosDOM.ctx.clip();
        
        if (gameState.snakeImage.complete && gameState.snakeImage.naturalWidth !== 0) {
            elementosDOM.ctx.drawImage(gameState.snakeImage, x, y, CONFIG.CELL_SIZE, CONFIG.CELL_SIZE);
            if (index === 0) {
                elementosDOM.ctx.fillStyle = "rgba(34, 197, 94, 0.2)";
                elementosDOM.ctx.fillRect(x, y, CONFIG.CELL_SIZE, CONFIG.CELL_SIZE);
            }
        } else {
            elementosDOM.ctx.fillStyle = index === 0 ? "#22c55e" : "#15803d";
            elementosDOM.ctx.fillRect(x + pad, y + pad, CONFIG.CELL_SIZE - (pad * 2), CONFIG.CELL_SIZE - (pad * 2));
        }
        elementosDOM.ctx.restore();
    });
}

// Atualiza a barra de progresso do HUD
function updateAchievementDisplay() {
    let currentAchievement = ACHIEVEMENTS[0];
    
    for (const achievement of ACHIEVEMENTS) {
        if (gameState.applesEaten >= achievement.applesRequired) {
            currentAchievement = achievement;
        }
    }
    
    elementosDOM.achievementElement.textContent = `${currentAchievement.emoji} ${currentAchievement.name}`;
    const nextAchievement = ACHIEVEMENTS.find(item => item.applesRequired > gameState.applesEaten);
    
    if (nextAchievement) {
        const totalForNextLevel = nextAchievement.applesRequired - currentAchievement.applesRequired;
        const progressTowardNext = gameState.applesEaten - currentAchievement.applesRequired;
        const percentProgress = (progressTowardNext / totalForNextLevel) * 100;
        
        elementosDOM.progressBar.style.width = `${percentProgress}%`;
        elementosDOM.progressBar.parentElement.setAttribute("aria-valuenow", Math.round(percentProgress));
    } else {
        elementosDOM.progressBar.style.width = "100%";
        elementosDOM.progressBar.parentElement.setAttribute("aria-valuenow", 100);
    }
}

function updateGameUI() {
    elementosDOM.scoreElement.textContent = gameState.score;
    elementosDOM.applesElement.textContent = gameState.applesEaten;
    elementosDOM.levelElement.textContent = gameState.currentLevel;
    
    if (gameState.score > gameState.personalRecord) {
        gameState.personalRecord = gameState.score;
        localStorage.setItem(CONFIG.STORAGE_KEY, gameState.personalRecord);
        elementosDOM.recordElement.textContent = gameState.personalRecord;
    }
}

// Trata tela de derrota e vitória
function endGame() {
    gameState.isRunning = false;
    clearInterval(gameState.gameInterval);
    elementosDOM.finalScoreElement.textContent = gameState.score;
    elementosDOM.gameOverModal.classList.add("active");
}

function victory() {
    gameState.isRunning = false;
    clearInterval(gameState.gameInterval);
    elementosDOM.victoryModal.classList.add("active");
}

function closeAllModals() {
    if (elementosDOM.startModal) elementosDOM.startModal.classList.remove("active");
    if (elementosDOM.gameOverModal) elementosDOM.gameOverModal.classList.remove("active");
    if (elementosDOM.victoryModal) elementosDOM.victoryModal.classList.remove("active");
}

// Define rota da cobra travando inversão de 180° instantânea
function setSnakeDirection(newDirection) {
    if (!gameState.isRunning) return;
    
    const oppositeDirections = {
        "UP": "DOWN", "DOWN": "UP",
        "LEFT": "RIGHT", "RIGHT": "LEFT"
    };
    
    if (newDirection !== oppositeDirections[gameState.currentDirection]) {
        gameState.nextDirection = newDirection;
    }
}

// Escuta as entradas do Teclado
document.addEventListener("keydown", (event) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) {
        event.preventDefault();
    }
    switch (event.key) {
        case "ArrowUp":    setSnakeDirection("UP"); break;
        case "ArrowDown":  setSnakeDirection("DOWN"); break;
        case "ArrowLeft":  setSnakeDirection("LEFT"); break; // CORRIGIDO: Era setDirection
        case "ArrowRight": setSnakeDirection("RIGHT"); break;
    }
});

// Escuta botões direcionais mobile
elementosDOM.controlButtons.forEach(button => {
    button.addEventListener("touchstart", (event) => {
        event.preventDefault();
        const direction = button.dataset.direction?.toUpperCase();
        if (direction) setSnakeDirection(direction);
    }, { passive: false });
    
    button.addEventListener("click", () => {
        const direction = button.dataset.direction?.toUpperCase();
        if (direction) setSnakeDirection(direction);
    });
});

// Escuta gestos Swipe
let swipeStartX = 0;
let swipeStartY = 0;

if (elementosDOM.canvas) {
    elementosDOM.canvas.addEventListener("touchstart", (event) => {
        swipeStartX = event.touches[0].clientX;
        swipeStartY = event.touches[0].clientY;
    }, { passive: true });

    elementosDOM.canvas.addEventListener("touchend", (event) => {
        if (!gameState.isRunning) return;
        
        const swipeEndX = event.changedTouches[0].clientX;
        const swipeEndY = event.changedTouches[0].clientY;
        const deltaX = swipeEndX - swipeStartX;
        const deltaY = swipeEndY - swipeStartY;
        const threshold = 30;
        
        if (Math.abs(deltaX) > Math.abs(deltaY)) {
            if (Math.abs(deltaX) > threshold) {
                setSnakeDirection(deltaX > 0 ? "RIGHT" : "LEFT");
            }
        } else {
            if (Math.abs(deltaY) > threshold) {
                setSnakeDirection(deltaY > 0 ? "DOWN" : "UP");
            }
        }
    }, { passive: true });
}

// Eventos de clique para reiniciar
elementosDOM.startButton.addEventListener("click", initializeGame);
elementosDOM.restartButton.addEventListener("click", initializeGame);
elementosDOM.victoryRestartButton.addEventListener("click", initializeGame);

// Carregamento Inicial da Janela
window.addEventListener("load", () => {
    initializeGameConfig();
    elementosDOM.startModal.classList.add("active");
    elementosDOM.recordElement.textContent = gameState.personalRecord;
    
    updateGameUI();
    updateAchievementDisplay();
    
    gameState.snake = [{
        x: Math.floor(gameConfig.COLS / 2),
        y: Math.floor(gameConfig.ROWS / 2)
    }];
    
    generateNewApple();
    renderGame();
});