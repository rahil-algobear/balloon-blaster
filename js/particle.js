/**
 * Particle system for visual effects when balloons are popped
 */
class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.startX = x;
        this.startY = y;
        
        // Random velocity
        const angle = Math.random() * Math.PI * 2;
        const speed = 2 + Math.random() * 4;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed - 1; // Slight upward bias
        
        // Visual properties
        this.color = color;
        this.size = 2 + Math.random() * 4;
        this.life = 1.0;
        this.decay = 0.02 + Math.random() * 0.02;
        
        // Physics
        this.gravity = 0.1;
        this.friction = 0.98;
        
        // Animation
        this.rotation = Math.random() * Math.PI * 2;
        this.rotationSpeed = (Math.random() - 0.5) * 0.2;
    }
    
    /**
     * Update particle physics and animation
     */
    update() {
        // Apply physics
        this.vy += this.gravity;
        this.vx *= this.friction;
        this.vy *= this.friction;
        
        // Update position
        this.x += this.vx;
        this.y += this.vy;
        
        // Update animation
        this.rotation += this.rotationSpeed;
        
        // Decay life
        this.life -= this.decay;
        
        return this.life > 0;
    }
    
    /**
     * Render the particle
     * @param {CanvasRenderingContext2D} ctx - Canvas rendering context
     */
    render(ctx) {
        if (this.life <= 0) return;
        
        ctx.save();
        
        // Apply transparency based on life
        ctx.globalAlpha = this.life;
        
        // Move to particle position
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);
        
        // Draw particle as a small square or circle
        ctx.fillStyle = this.color;
        
        if (Math.random() > 0.5) {
            // Draw as circle
            ctx.beginPath();
            ctx.arc(0, 0, this.size * this.life, 0, Math.PI * 2);
            ctx.fill();
        } else {
            // Draw as square
            const size = this.size * this.life;
            ctx.fillRect(-size/2, -size/2, size, size);
        }
        
        ctx.restore();
    }
}

/**
 * Particle system manager
 */
class ParticleSystem {
    constructor() {
        this.particles = [];
    }
    
    /**
     * Create explosion effect at specified location
     * @param {number} x - X coordinate
     * @param {number} y - Y coordinate
     * @param {string} color - Base color for particles
     * @param {number} count - Number of particles to create
     */
    createExplosion(x, y, color, count = 8) {
        for (let i = 0; i < count; i++) {
            // Create particles with slight color variations
            const particleColor = this.varyColor(color);
            this.particles.push(new Particle(x, y, particleColor));
        }
    }
    
    /**
     * Update all particles
     */
    update() {
        // Update particles and remove dead ones
        this.particles = this.particles.filter(particle => particle.update());
    }
    
    /**
     * Render all particles
     * @param {CanvasRenderingContext2D} ctx - Canvas rendering context
     */
    render(ctx) {
        this.particles.forEach(particle => particle.render(ctx));
    }
    
    /**
     * Get number of active particles
     * @returns {number} Number of active particles
     */
    getParticleCount() {
        return this.particles.length;
    }
    
    /**
     * Clear all particles
     */
    clear() {
        this.particles = [];
    }
    
    /**
     * Create color variations for particles
     * @param {string} baseColor - Base hex color
     * @returns {string} Varied hex color
     */
    varyColor(baseColor) {
        const hex = baseColor.replace('#', '');
        let r = parseInt(hex.substr(0, 2), 16);
        let g = parseInt(hex.substr(2, 2), 16);
        let b = parseInt(hex.substr(4, 2), 16);
        
        // Add random variation
        const variation = 30;
        r = Math.max(0, Math.min(255, r + (Math.random() - 0.5) * variation));
        g = Math.max(0, Math.min(255, g + (Math.random() - 0.5) * variation));
        b = Math.max(0, Math.min(255, b + (Math.random() - 0.5) * variation));
        
        return `#${Math.floor(r).toString(16).padStart(2, '0')}${Math.floor(g).toString(16).padStart(2, '0')}${Math.floor(b).toString(16).padStart(2, '0')}`;
    }
}