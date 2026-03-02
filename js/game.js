/**
 * Main game class that manages the entire Balloon Blaster game
 */
class Game {
    constructor() {
        // Canvas setup
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        
        // Responsive canvas sizing
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());
        
        // Game systems
        this.audioSystem = new AudioSystem();
        this.particleSystem = new ParticleSystem();
        
        // Game state
        this.gameState = 'start'; // 'start', 'playing', 'paused', 'gameOver'
        this.balloons = [];
        
        // Game statistics
        this.score = 0;
        this.lives = 3;
        this.level = 1;
        this.balloonsPopped = 0;
        this.totalClicks = 0;
        this.balloonsEscaped = 0;
        
        // Combo system
        this.combo = 0;
        this.comboTimer = 0;
        this.comboTimeout = 2000; // 2 seconds
        this.lastPopTime = 0;
        
        // Difficulty scaling
        this.spawnRate = 0.02; // Probability per frame
        this.maxBalloons = 8;
        this.difficultyTimer = 0;
        this.levelUpThreshold = 500; // Points needed for next level
        
        // Animation
        this.lastTime = 0;
        this.animationId = null;
        
        // UI elements
        this.setupUI();
        
        // Input handling
        this.setupInputHandlers();
        
        // Start the game loop
        this.gameLoop();
    }
    
    /**
     * Setup responsive canvas sizing
     */
    resizeCanvas() {
        const container = document.getElementById('gameContainer');
        const maxWidth = Math.min(window.innerWidth - 40, 800);
        const maxHeight = Math.min(window.innerHeight - 40, 600);
        
        // Maintain aspect ratio
        const aspectRatio = 800 / 600;
        let width = maxWidth;
        let height = width / aspectRatio;
        
        if (height > maxHeight) {
            height = maxHeight;
            width = height * aspectRatio;
        }
        
        this.canvas.style.width = width + 'px';
        this.canvas.style.height = height + 'px';
        
        // Keep internal resolution consistent
        this.canvas.width = 800;
        this.canvas.height = 600;
    }
    
    /**
     * Setup UI event handlers
     */
    setupUI() {
        // Pause button
        document.getElementById('pauseBtn').addEventListener('click', () => {
            if (this.gameState === 'playing') {
                this.pauseGame();
            }
        });
    }
    
    /**
     * Setup input event handlers
     */
    setupInputHandlers() {
        // Mouse input
        this.canvas.addEventListener('click', (e) => this.handleClick(e));
        
        // Touch input for mobile
        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            const rect = this.canvas.getBoundingClientRect();
            const scaleX = this.canvas.width / rect.width;
            const scaleY = this.canvas.height / rect.height;
            
            const x = (touch.clientX - rect.left) * scaleX;
            const y = (touch.clientY - rect.top) * scaleY;
            
            this.handleClickAt(x, y);
        });
        
        // Keyboard input
        document.addEventListener('keydown', (e) => {
            switch (e.code) {
                case 'Space':
                case 'Escape':
                    if (this.gameState === 'playing') {
                        this.pauseGame();
                    } else if (this.gameState === 'paused') {
                        this.resumeGame();
                    }
                    e.preventDefault();
                    break;
            }
        });
    }
    
    /**
     * Handle mouse click events
     * @param {MouseEvent} e - Mouse event
     */
    handleClick(e) {
        if (this.gameState !== 'playing') return;
        
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        
        const x = (e.clientX - rect.left) * scaleX;
        const y = (e.clientY - rect.top) * scaleY;
        
        this.handleClickAt(x, y);
    }
    
    /**
     * Handle click/touch at specific coordinates
     * @param {number} x - X coordinate
     * @param {number} y - Y coordinate
     */
    handleClickAt(x, y) {
        if (this.gameState !== 'playing') return;
        
        this.totalClicks++;
        
        // Check if any balloon was hit
        let balloonHit = false;
        
        // Check balloons from front to back (reverse order)
        for (let i = this.balloons.length - 1; i >= 0; i--) {
            const balloon = this.balloons[i];
            
            if (balloon.containsPoint(x, y)) {
                // Pop the balloon
                const points = balloon.pop();
                this.balloonsPopped++;
                balloonHit = true;
                
                // Handle combo system
                const currentTime = Date.now();
                if (currentTime - this.lastPopTime < this.comboTimeout) {
                    this.combo++;
                } else {
                    this.combo = 1;
                }
                this.lastPopTime = currentTime;
                this.comboTimer = this.comboTimeout;
                
                // Calculate score with combo multiplier
                const comboMultiplier = Math.min(this.combo, 10); // Cap at 10x
                const finalPoints = points * comboMultiplier;
                this.score += finalPoints;
                
                // Create particle explosion
                this.particleSystem.createExplosion(balloon.x, balloon.y, balloon.color, 6 + this.combo);
                
                // Play audio
                if (this.combo > 1) {
                    this.audioSystem.playComboSound(this.combo);
                    this.showComboDisplay(this.combo, finalPoints);
                } else {
                    this.audioSystem.playPopSound();
                }
                
                // Remove balloon
                this.balloons.splice(i, 1);
                
                // Check for level up
                this.checkLevelUp();
                
                break; // Only pop one balloon per click
            }
        }
        
        // If no balloon was hit, reset combo
        if (!balloonHit) {
            this.combo = 0;
            this.comboTimer = 0;
        }
    }
    
    /**
     * Show combo display UI
     * @param {number} combo - Current combo count
     * @param {number} points - Points earned
     */
    showComboDisplay(combo, points) {
        const comboDisplay = document.getElementById('comboDisplay');
        comboDisplay.textContent = `${combo}x COMBO! +${points}`;
        comboDisplay.classList.add('show');
        
        setTimeout(() => {
            comboDisplay.classList.remove('show');
        }, 1500);
    }
    
    /**
     * Check if player should level up
     */
    checkLevelUp() {
        const newLevel = Math.floor(this.score / this.levelUpThreshold) + 1;
        
        if (newLevel > this.level) {
            this.level = newLevel;
            this.audioSystem.playLevelUpSound();
            
            // Increase difficulty
            this.spawnRate = Math.min(0.05, this.spawnRate + 0.005);
            this.maxBalloons = Math.min(15, this.maxBalloons + 1);
            
            this.updateUI();
        }
    }
    
    /**
     * Main game loop
     * @param {number} currentTime - Current timestamp
     */
    gameLoop(currentTime = 0) {
        const deltaTime = currentTime - this.lastTime;
        this.lastTime = currentTime;
        
        if (this.gameState === 'playing') {
            this.update(deltaTime);
        }
        
        this.render();
        
        this.animationId = requestAnimationFrame((time) => this.gameLoop(time));
    }
    
    /**
     * Update game logic
     * @param {number} deltaTime - Time since last frame
     */
    update(deltaTime) {
        // Update combo timer
        if (this.comboTimer > 0) {
            this.comboTimer -= deltaTime;
            if (this.comboTimer <= 0) {
                this.combo = 0;
            }
        }
        
        // Spawn new balloons
        if (Math.random() < this.spawnRate && this.balloons.length < this.maxBalloons) {
            this.spawnBalloon();
        }
        
        // Update balloons
        for (let i = this.balloons.length - 1; i >= 0; i--) {
            const balloon = this.balloons[i];
            balloon.update(deltaTime);
            
            // Check if balloon escaped
            if (balloon.hasEscaped()) {
                this.balloons.splice(i, 1);
                this.balloonsEscaped++;
                this.loseLife();
            }
        }
        
        // Update particle system
        this.particleSystem.update();
        
        // Update UI
        this.updateUI();
    }
    
    /**
     * Spawn a new balloon
     */
    spawnBalloon() {
        const x = Math.random() * (this.canvas.width - 100) + 50;
        const y = this.canvas.height + 50;
        
        const balloon = new Balloon(x, y, this.canvas);
        this.balloons.push(balloon);
    }
    
    /**
     * Player loses a life
     */
    loseLife() {
        this.lives--;
        this.audioSystem.playLifeLostSound();
        
        if (this.lives <= 0) {
            this.gameOver();
        }
        
        this.updateUI();
    }
    
    /**
     * Render the game
     */
    render() {
        // Clear canvas
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw background gradient
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height);
        gradient.addColorStop(0, '#87CEEB');
        gradient.addColorStop(1, '#E0F6FF');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        if (this.gameState === 'playing' || this.gameState === 'paused') {
            // Draw balloons
            this.balloons.forEach(balloon => balloon.render(this.ctx));
            
            // Draw particles
            this.particleSystem.render(this.ctx);
            
            // Draw crosshair
            this.drawCrosshair();
        }
    }
    
    /**
     * Draw crosshair in center of screen
     */
    drawCrosshair() {
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;
        const size = 10;
        
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
        this.ctx.lineWidth = 2;
        this.ctx.lineCap = 'round';
        
        // Horizontal line
        this.ctx.beginPath();
        this.ctx.moveTo(centerX - size, centerY);
        this.ctx.lineTo(centerX + size, centerY);
        this.ctx.stroke();
        
        // Vertical line
        this.ctx.beginPath();
        this.ctx.moveTo(centerX, centerY - size);
        this.ctx.lineTo(centerX, centerY + size);
        this.ctx.stroke();
        
        // Center dot
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        this.ctx.beginPath();
        this.ctx.arc(centerX, centerY, 2, 0, Math.PI * 2);
        this.ctx.fill();
    }
    
    /**
     * Update UI elements
     */
    updateUI() {
        document.getElementById('scoreDisplay').textContent = this.score;
        document.getElementById('livesDisplay').textContent = this.lives;
        document.getElementById('levelDisplay').textContent = this.level;
    }
    
    /**
     * Start a new game
     */
    startGame() {
        // Reset game state
        this.gameState = 'playing';
        this.score = 0;
        this.lives = 3;
        this.level = 1;
        this.balloonsPopped = 0;
        this.totalClicks = 0;
        this.balloonsEscaped = 0;
        this.combo = 0;
        this.comboTimer = 0;
        
        // Reset difficulty
        this.spawnRate = 0.02;
        this.maxBalloons = 8;
        
        // Clear game objects
        this.balloons = [];
        this.particleSystem.clear();
        
        // Show game UI
        document.getElementById('startScreen').style.display = 'none';
        document.getElementById('pauseScreen').style.display = 'none';
        document.getElementById('gameOverScreen').style.display = 'none';
        document.getElementById('hud').style.display = 'flex';
        
        // Update UI
        this.updateUI();
        
        // Resume audio context
        this.audioSystem.resumeAudioContext();
    }
    
    /**
     * Pause the game
     */
    pauseGame() {
        if (this.gameState === 'playing') {
            this.gameState = 'paused';
            document.getElementById('pauseScreen').style.display = 'flex';
        }
    }
    
    /**
     * Resume the game
     */
    resumeGame() {
        if (this.gameState === 'paused') {
            this.gameState = 'playing';
            document.getElementById('pauseScreen').style.display = 'none';
        }
    }
    
    /**
     * End the game
     */
    gameOver() {
        this.gameState = 'gameOver';
        this.audioSystem.playGameOverSound();
        
        // Calculate accuracy
        const accuracy = this.totalClicks > 0 ? Math.round((this.balloonsPopped / this.totalClicks) * 100) : 0;
        
        // Update game over screen
        document.getElementById('finalScore').textContent = `Final Score: ${this.score}`;
        document.getElementById('finalLevel').textContent = `Level Reached: ${this.level}`;
        document.getElementById('balloonsPopped').textContent = `Balloons Popped: ${this.balloonsPopped}`;
        document.getElementById('accuracy').textContent = `Accuracy: ${accuracy}%`;
        
        // Show game over screen
        document.getElementById('hud').style.display = 'none';
        document.getElementById('gameOverScreen').style.display = 'flex';
    }
    
    /**
     * Show start screen
     */
    showStartScreen() {
        this.gameState = 'start';
        
        // Hide all other screens
        document.getElementById('pauseScreen').style.display = 'none';
        document.getElementById('gameOverScreen').style.display = 'none';
        document.getElementById('hud').style.display = 'none';
        
        // Show start screen
        document.getElementById('startScreen').style.display = 'flex';
        
        // Clear game objects
        this.balloons = [];
        this.particleSystem.clear();
    }
}