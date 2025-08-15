// --- ASSET LOADING ---
const playerImg = new Image();
playerImg.src = 'https://i.postimg.cc/MTsT3C6b/player.png';
const obstacleImg = new Image();
obstacleImg.src = 'https://i.postimg.cc/7hfLFKbv/obstacle.webp';
const spikesImg = new Image();
spikesImg.src = 'https://i.postimg.cc/ZRYncbS5/spikes.png';
const backgroundImg = new Image();
backgroundImg.src = 'https://i.postimg.cc/KYD4BKCW/background.webp';

let assetsLoaded = 0;
const totalAssets = 4;
function assetLoaded() {
    assetsLoaded++;
    if (assetsLoaded === totalAssets) {
        init();
    }
}
playerImg.onload = assetLoaded;
obstacleImg.onload = assetLoaded;
spikesImg.onload = assetLoaded;
backgroundImg.onload = assetLoaded;

// --- UI ELEMENTS ---
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const startScreen = document.getElementById('start-screen');
const gameOverScreen = document.getElementById('game-over-screen');
const scoreDisplay = document.getElementById('score-display');
const scoreEl = document.getElementById('score');
const finalScoreEl = document.getElementById('final-score');
const restartButton = document.getElementById('restart-button');
const highScoreDisplay = document.getElementById('high-score-display');
const highScoreEl = document.getElementById('high-score');

// --- GAME CONFIG ---
const canvasWidth = 800;
const canvasHeight = 600;
canvas.width = canvasWidth;
canvas.height = canvasHeight;

const SPIKE_HEIGHT = 20;

const HIGH_SCORE_KEY = 'flappyRobotHighScore';

let gameState = 'START';
let gameSpeed, score, obstacles, player, frameCount, highScore;

class Player {
    constructor() {
        this.x = 150;
        this.y = canvasHeight / 2;
        this.width = 50;
        this.height = 50;
        this.velocityY = 0;
        this.gravity = 0.4;
        this.flapStrength = -8;
    }

    flap() {
        if (gameState === 'PLAYING') {
            this.velocityY = this.flapStrength;
        }
    }

    update() {
        this.velocityY += this.gravity;
        this.y += this.velocityY;

        if (this.y < SPIKE_HEIGHT || this.y + this.height > canvasHeight - SPIKE_HEIGHT) {
            endGame();
        }
    }

    draw() {
        ctx.drawImage(playerImg, this.x, this.y, this.width, this.height);
    }
}

class Obstacle {
    constructor(x, gapY, gapHeight, speed) {
        this.x = x;
        this.width = 80;
        this.speed = speed;
        this.passed = false;
        this.topY = 0;
        this.topHeight = gapY;
        this.bottomY = gapY + gapHeight;
        this.bottomHeight = canvasHeight - this.bottomY;
    }

    update() {
        this.x -= this.speed;
    }

    draw() {
        ctx.drawImage(obstacleImg, this.x, this.topY, this.width, this.topHeight);
        ctx.drawImage(obstacleImg, this.x, this.bottomY, this.width, this.bottomHeight);
    }
}

class Background {
    constructor() {
        this.x = 0;
        this.speed = 1;
    }

    update(gameSpeed) {
        this.x -= this.speed * (gameSpeed / 4);
        if (this.x <= -canvasWidth) {
            this.x = 0;
        }
    }
    
    draw() {
        ctx.drawImage(backgroundImg, this.x, 0, canvasWidth, canvasHeight);
        ctx.drawImage(backgroundImg, this.x + canvasWidth, 0, canvasWidth, canvasHeight);
    }
}

let background;

function resetGame() {
    gameSpeed = 4;
    score = 0;
    frameCount = 0;
    obstacles = [];
    player = new Player();
    background = new Background();
    scoreEl.textContent = score;
    finalScoreEl.textContent = score;
    spawnObstacle();
}

function startGame() {
    if (gameState !== 'PLAYING') {
        gameState = 'PLAYING';
        startScreen.classList.add('hidden');
        gameOverScreen.classList.add('hidden');
        scoreDisplay.classList.remove('hidden');
        highScoreDisplay.classList.remove('hidden');
        resetGame();
        gameLoop();
    }
}

function endGame() {
    if (gameState !== 'GAME_OVER') {
        gameState = 'GAME_OVER';
        scoreDisplay.classList.add('hidden');
        highScoreDisplay.classList.add('hidden');
        gameOverScreen.classList.remove('hidden');
        finalScoreEl.textContent = score;
        
        if (score > highScore) {
            highScore = score;
            highScoreEl.textContent = highScore;
            localStorage.setItem(HIGH_SCORE_KEY, highScore.toString());
        }
    }
}

function spawnObstacle() {
    const minGap = 200;
    const maxGap = 250;
    const gapHeight = Math.random() * (maxGap - minGap) + minGap;
    const gapY = Math.random() * (canvasHeight - gapHeight - SPIKE_HEIGHT * 4) + SPIKE_HEIGHT * 2;
    obstacles.push(new Obstacle(canvasWidth, gapY, gapHeight, gameSpeed));
}

function handleObstacles() {
    const spawnInterval = Math.max(50, 120 - gameSpeed * 5);
    if (frameCount % Math.floor(spawnInterval) === 0) {
        spawnObstacle();
    }

    for (let i = obstacles.length - 1; i >= 0; i--) {
        let o = obstacles[i];
        o.update();
        o.draw();

        if (o.x + o.width < 0) {
            obstacles.splice(i, 1);
        }

        if (!o.passed && o.x + o.width < player.x) {
            score++;
            scoreEl.textContent = score;
            o.passed = true;
        }

        if (
            player.x < o.x + o.width &&
            player.x + player.width > o.x &&
            (player.y < o.topHeight || player.y + player.height > o.bottomY)
        ) {
            endGame();
        }
    }
}

function drawSpikes() {
    const spikeWidth = spikesImg.width;
    for (let i = 0; i * spikeWidth < canvasWidth; i++) {
        ctx.drawImage(spikesImg, i * spikeWidth, 0, spikeWidth, SPIKE_HEIGHT);
        ctx.save();
        ctx.translate(i * spikeWidth, canvasHeight);
        ctx.scale(1, -1);
        ctx.drawImage(spikesImg, 0, 0, spikeWidth, SPIKE_HEIGHT);
        ctx.restore();
    }
}

function gameLoop() {
    if (gameState !== 'PLAYING') return;

    frameCount++;
    gameSpeed += 0.002;
    player.update();
    background.update(gameSpeed);
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);
    background.draw();
    handleObstacles();
    player.draw();
    drawSpikes();

    requestAnimationFrame(gameLoop);
}

function init() {
    resetGame();
    background.draw();
    drawSpikes();
    player.draw();

    window.addEventListener('keydown', (e) => {
        if (e.code === 'Space') {
            if (gameState !== 'PLAYING') {
                startGame();
            }
            player.flap();
        }
    });

    window.addEventListener('mousedown', () => {
        if (gameState !== 'PLAYING') {
            startGame();
        }
        player.flap();
    });

    restartButton.addEventListener('click', (e) => {
        e.stopPropagation();
        startGame();
    });
    
    loadHighScore();
}

function loadHighScore() {
    highScore = parseInt(localStorage.getItem(HIGH_SCORE_KEY) || '0', 10);
    highScoreEl.textContent = highScore;
}