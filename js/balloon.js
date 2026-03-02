/**
 * Balloon class for managing individual balloon entities
 */
class Balloon {
    constructor(x, y, canvas) {
        this.x = x;
        this.y = y;
        this.canvas = canvas;
        
        // Random balloon properties
        this.radius = 20 + Math.random() * 30; // 20-50px radius
        this.speed = 1 + Math.random() * 2; // 1-3 pixels per frame
        this.color = this.getRandomColor();
        this.stringColor = '#8B4513';
        
        // Animation properties
        this.bobOffset = Math.random() * Math.PI * 2;
        this.bobSpeed = 0.02 + Math.random() * 0.02;
        this.bobAmplitude = 2 + Math.random() * 3;
        
        // Scoring properties
        this.basePoints = Math.floor(this.radius / 10) * 10; // Smaller balloons = more points
        this.popped = false;
        
        // Visual effects
        this.glowIntensity = 0.5 + Math.random() * 0.5;
        this.rotation = 0;
        this.rotationSpeed = (Math.random() - 0.5) * 0.02;
    }
    
    /**
     * Get a random balloon color
     * @returns {string} Hex color string
     */
    getRandomColor() {
        const colors = [
            '#FF6B6B', // Red
            '#4ECDC4', // Teal
            '#45B7D1', // Blue
            '#96CEB4', // Green
            '#FFEAA7', // Yellow
            '#DDA0DD', // Plum
            '#98D8C8', // Mint
            '#F7DC6F', // Light Yellow
            '#BB8FCE', // Light Purple
            '#85C1E9'  // Light Blue
        ];
        return colors[Math.floor(Math.random() * colors.length)];
    }
    
    /**
     * Update balloon position and animation
     * @param {number} deltaTime - Time since last frame
     */
    update(deltaTime) {
        if (this.popped) return;
        
        // Move upward
        this.y -= this.speed;
        
        // Add horizontal bobbing motion
        this.bobOffset += this.bobSpeed;
        const bobX = Math.sin(this.bobOffset) * this.bobAmplitude;
        this.x += bobX * 0.1;
        
        // Rotate balloon slightly
        this.rotation += this.rotationSpeed;
        
        // Keep balloon within horizontal bounds (with some leeway)
        if (this.x < -this.radius) {
            this.x = this.canvas.width + this.radius;
        } else if (this.x > this.canvas.width + this.radius) {
            this.x = -this.radius;
        }
    }
    
    /**
     * Render the balloon on the canvas
     * @param {CanvasRenderingContext2D} ctx - Canvas rendering context
     */
    render(ctx) {
        if (this.popped) return;
        
        ctx.save();
        
        // Draw balloon string first (behind balloon)
        this.drawString(ctx);
        
        // Move to balloon center for rotation
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);
        
        // Draw balloon glow effect
        this.drawGlow(ctx);
        
        // Draw main balloon
        this.drawBalloon(ctx);
        
        // Draw balloon highlight
        this.drawHighlight(ctx);
        
        ctx.restore();
    }
    
    /**
     * Draw the balloon string
     * @param {CanvasRenderingContext2D} ctx - Canvas rendering context
     */
    drawString(ctx) {
        const stringLength = 40 + Math.sin(this.bobOffset) * 5;
        
        ctx.strokeStyle = this.stringColor;
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        
        ctx.beginPath();
        ctx.moveTo(this.x, this.y + this.radius);
        
        // Draw curved string
        const controlX = this.x + Math.sin(this.bobOffset * 2) * 10;
        const controlY = this.y + this.radius + stringLength / 2;
        const endX = this.x + Math.sin(this.bobOffset * 1.5) * 5;
        const endY = this.y + this.radius + stringLength;
        
        ctx.quadraticCurveTo(controlX, controlY, endX, endY);
        ctx.stroke();
    }
    
    /**
     * Draw balloon glow effect
     * @param {CanvasRenderingContext2D} ctx - Canvas rendering context
     */
    drawGlow(ctx) {
        const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, this.radius + 10);
        gradient.addColorStop(0, this.color + '40'); // Semi-transparent
        gradient.addColorStop(1, this.color + '00'); // Fully transparent
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius + 10, 0, Math.PI * 2);
        ctx.fill();
    }
    
    /**
     * Draw the main balloon body
     * @param {CanvasRenderingContext2D} ctx - Canvas rendering context
     */
    drawBalloon(ctx) {
        // Main balloon gradient
        const gradient = ctx.createRadialGradient(
            -this.radius * 0.3, -this.radius * 0.3, 0,
            0, 0, this.radius
        );
        gradient.addColorStop(0, this.lightenColor(this.color, 0.3));
        gradient.addColorStop(0.7, this.color);
        gradient.addColorStop(1, this.darkenColor(this.color, 0.2));
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
        ctx.fill();
        
        // Balloon outline
        ctx.strokeStyle = this.darkenColor(this.color, 0.3);
        ctx.lineWidth = 1;
        ctx.stroke();
    }
    
    /**
     * Draw balloon highlight
     * @param {CanvasRenderingContext2D} ctx - Canvas rendering context
     */
    drawHighlight(ctx) {
        const highlightGradient = ctx.createRadialGradient(
            -this.radius * 0.4, -this.radius * 0.4, 0,
            -this.radius * 0.4, -this.radius * 0.4, this.radius * 0.6
        );
        highlightGradient.addColorStop(0, 'rgba(255, 255, 255, 0.8)');
        highlightGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
        
        ctx.fillStyle = highlightGradient;
        ctx.beginPath();
        ctx.arc(-this.radius * 0.3, -this.radius * 0.3, this.radius * 0.4, 0, Math.PI * 2);
        ctx.fill();
    }
    
    /**
     * Check if a point is inside the balloon
     * @param {number} x - X coordinate
     * @param {number} y - Y coordinate
     * @returns {boolean} True if point is inside balloon
     */
    containsPoint(x, y) {
        if (this.popped) return false;
        
        const dx = x - this.x;
        const dy = y - this.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        return distance <= this.radius;
    }
    
    /**
     * Check if balloon has escaped off screen
     * @returns {boolean} True if balloon has escaped
     */
    hasEscaped() {
        return this.y + this.radius < -50; // Give some buffer
    }
    
    /**
     * Pop the balloon
     * @returns {number} Points awarded for popping this balloon
     */
    pop() {
        if (this.popped) return 0;
        
        this.popped = true;
        return this.basePoints;
    }
    
    /**
     * Lighten a hex color
     * @param {string} color - Hex color string
     * @param {number} amount - Amount to lighten (0-1)
     * @returns {string} Lightened hex color
     */
    lightenColor(color, amount) {
        const hex = color.replace('#', '');
        const r = parseInt(hex.substr(0, 2), 16);
        const g = parseInt(hex.substr(2, 2), 16);
        const b = parseInt(hex.substr(4, 2), 16);
        
        const newR = Math.min(255, Math.floor(r + (255 - r) * amount));
        const newG = Math.min(255, Math.floor(g + (255 - g) * amount));
        const newB = Math.min(255, Math.floor(b + (255 - b) * amount));
        
        return `#${newR.toString(16).padStart(2, '0')}${newG.toString(16).padStart(2, '0')}${newB.toString(16).padStart(2, '0')}`;
    }
    
    /**
     * Darken a hex color
     * @param {string} color - Hex color string
     * @param {number} amount - Amount to darken (0-1)
     * @returns {string} Darkened hex color
     */
    darkenColor(color, amount) {
        const hex = color.replace('#', '');
        const r = parseInt(hex.substr(0, 2), 16);
        const g = parseInt(hex.substr(2, 2), 16);
        const b = parseInt(hex.substr(4, 2), 16);
        
        const newR = Math.floor(r * (1 - amount));
        const newG = Math.floor(g * (1 - amount));
        const newB = Math.floor(b * (1 - amount));
        
        return `#${newR.toString(16).padStart(2, '0')}${newG.toString(16).padStart(2, '0')}${newB.toString(16).padStart(2, '0')}`;
    }
}