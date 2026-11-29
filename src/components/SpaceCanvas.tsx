import React, { useEffect, useRef } from 'react';

interface SpaceCanvasProps {
  mode: 'earth' | 'mars' | 'starship' | 'ambient';
  interactive?: boolean;
}

export default function SpaceCanvas({ mode, interactive = true }: SpaceCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    
    // Initialize width and height immediately using bounding client rect
    const initialRect = canvas.getBoundingClientRect();
    let width = Math.floor(initialRect.width) || 800;
    let height = Math.floor(initialRect.height) || 600;

    // Set initial size
    canvas.width = width * window.devicePixelRatio;
    canvas.height = height * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    // Handle resizing
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const entryWidth = Math.floor(entry.contentRect.width);
        const entryHeight = Math.floor(entry.contentRect.height);
        
        if (entryWidth > 0 && entryHeight > 0) {
          width = entryWidth;
          height = entryHeight;
          // Match drawing buffer to layout size
          canvas.width = width * window.devicePixelRatio;
          canvas.height = height * window.devicePixelRatio;
          ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
        }
      }
    });

    resizeObserver.observe(canvas);

    // Simulation variables
    let angle = 0;
    const stars: { x: number; y: number; r: number; alpha: number; speed: number }[] = [];
    
    // Seed starfields
    const maxStars = mode === 'starship' ? 120 : 80;
    for (let i = 0; i < maxStars; i++) {
      stars.push({
        x: Math.random() * 1920,
        y: Math.random() * 1080,
        r: Math.random() * 1.5 + 0.5,
        alpha: Math.random() * 0.8 + 0.2,
        speed: Math.random() * 0.4 + 0.1
      });
    }

    // Interactive mouse coordinates
    let mouseX = 0;
    let mouseY = 0;
    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouseX = e.clientX - rect.left;
      mouseY = e.clientY - rect.top;
    };

    if (interactive) {
      canvas.addEventListener('mousemove', handleMouseMove);
    }

    // Animation Loop
    const render = () => {
      if (width <= 0 || height <= 0) {
        animationFrameId = requestAnimationFrame(render);
        return;
      }

      // Clear canvas with subtle transparency for trails
      ctx.fillStyle = mode === 'starship' ? 'rgba(3, 7, 18, 0.2)' : 'rgb(2, 6, 23)';
      ctx.fillRect(0, 0, width, height);

      // 1. Draw static or moving starry background
      stars.forEach((star) => {
        // Starship speed effect
        if (mode === 'starship') {
          star.x -= star.speed * 15;
          if (star.x < 0) {
            star.x = width;
            star.y = Math.random() * height;
          }
          ctx.beginPath();
          ctx.strokeStyle = `rgba(224, 242, 254, ${star.alpha})`;
          ctx.lineWidth = star.r;
          ctx.moveTo(star.x, star.y);
          ctx.lineTo(star.x + star.speed * 8, star.y);
          ctx.stroke();
        } else {
          // Subtle twinkle
          star.alpha += (Math.random() - 0.5) * 0.05;
          if (star.alpha < 0.1) star.alpha = 0.1;
          if (star.alpha > 0.9) star.alpha = 0.9;
          
          ctx.fillStyle = `rgba(255, 255, 255, ${star.alpha})`;
          ctx.beginPath();
          ctx.arc(star.x % width, star.y % height, star.r, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // 2. Draw active modes
      if (mode === 'earth') {
        // Rotating Earth Globe
        angle += 0.002;
        const centerX = width * 0.5;
        const centerY = height * 0.55;
        const radius = Math.min(width, height) * 0.28;

        // Soft outer atmospheric glow
        const glowGrad = ctx.createRadialGradient(centerX, centerY, radius * 0.9, centerX, centerY, radius * 1.4);
        glowGrad.addColorStop(0, 'rgba(56, 189, 248, 0.2)');
        glowGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.05)');
        glowGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = glowGrad;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius * 1.4, 0, Math.PI * 2);
        ctx.fill();

        // Main Earth Sphere
        ctx.save();
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.clip();

        // Deep ocean color
        ctx.fillStyle = '#0f172a';
        ctx.fill();

        // Simulating continents
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1.5;

        // Draw spinning latitude lines representing terrain
        for (let lat = -5; lat <= 5; lat++) {
          const latY = centerY + (lat * radius * 0.16);
          const rWidth = Math.sqrt(Math.max(0, radius * radius - (latY - centerY) * (latY - centerY)));
          ctx.beginPath();
          ctx.ellipse(centerX, latY, rWidth, rWidth * 0.22, 0, angle * (lat % 2 === 0 ? 1 : -1), Math.PI * 2);
          ctx.stroke();
          
          // Draw dynamic "islands/cities" along orbits
          ctx.fillStyle = 'rgba(249, 115, 22, 0.6)';
          for (let p = 0; p < 3; p++) {
            const pAngle = angle + (p * Math.PI * 0.6) + lat;
            const dotX = centerX + Math.cos(pAngle) * rWidth;
            const dotY = latY + Math.sin(pAngle) * rWidth * 0.22;
            ctx.beginPath();
            ctx.arc(dotX, dotY, 2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();

        // Starlink satellite constellation mesh
        const numSatellites = 16;
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.15)';
        ctx.lineWidth = 0.5;
        const satRadius = radius * 1.25;

        const satCoords: { x: number; y: number }[] = [];

        for (let s = 0; s < numSatellites; s++) {
          // Orbit angle offset
          const satAngle = (s * Math.PI * 2) / numSatellites + angle * 1.5;
          const sx = centerX + Math.cos(satAngle) * satRadius;
          const sy = centerY + Math.sin(satAngle) * satRadius * 0.45;
          satCoords.push({ x: sx, y: sy });

          // Draw orbital ring
          ctx.beginPath();
          ctx.ellipse(centerX, centerY, satRadius, satRadius * 0.45, 0, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.03)';
          ctx.stroke();

          // Satellite dot
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(sx, sy, 3, 0, Math.PI * 2);
          ctx.fill();

          // Satellite signals to cursor or center
          if (interactive && Math.hypot(mouseX - sx, mouseY - sy) < 110) {
            ctx.strokeStyle = 'rgba(249, 115, 22, 0.4)';
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(mouseX, mouseY);
            ctx.stroke();
          }
        }

        // Draw connections between satellites
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
        ctx.beginPath();
        for (let s = 0; s < satCoords.length; s++) {
          const next = satCoords[(s + 1) % satCoords.length];
          ctx.moveTo(satCoords[s].x, satCoords[s].y);
          ctx.lineTo(next.x, next.y);
        }
        ctx.stroke();

      } else if (mode === 'mars') {
        // Red Planet Mars
        angle += 0.0015;
        const centerX = width * 0.5;
        const centerY = height * 0.5;
        const radius = Math.min(width, height) * 0.28;

        // Atmospheric reddish glow
        const glowGrad = ctx.createRadialGradient(centerX, centerY, radius * 0.95, centerX, centerY, radius * 1.4);
        glowGrad.addColorStop(0, 'rgba(249, 115, 22, 0.25)');
        glowGrad.addColorStop(0.5, 'rgba(239, 68, 68, 0.06)');
        glowGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = glowGrad;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius * 1.4, 0, Math.PI * 2);
        ctx.fill();

        // Mars Base Circle
        ctx.save();
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.clip();

        // Oceans of iron-oxide rust
        ctx.fillStyle = '#451a03';
        ctx.fill();

        // Polar caps and craters lines
        ctx.fillStyle = '#a16207';
        ctx.strokeStyle = '#f97316';
        ctx.lineWidth = 1.0;

        // Shading lines
        for (let lat = -6; lat <= 6; lat++) {
          const latY = centerY + (lat * radius * 0.15);
          const rWidth = Math.sqrt(Math.max(0, radius * radius - (latY - centerY) * (latY - centerY)));
          ctx.beginPath();
          ctx.ellipse(centerX, latY, rWidth, rWidth * 0.3, 0, angle * 1.2, Math.PI * 2);
          ctx.stroke();
        }

        // Polar ice caps (North & South)
        ctx.fillStyle = '#fecdd3';
        ctx.beginPath();
        ctx.ellipse(centerX, centerY - radius * 0.92, radius * 0.25, radius * 0.06, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.ellipse(centerX, centerY + radius * 0.92, radius * 0.2, radius * 0.05, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();

        // Trajectory / Flightpaths (Mars Cargo missions)
        ctx.strokeStyle = 'rgba(249, 115, 22, 0.3)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(centerX, centerY, radius * 1.3, radius * 0.7, Math.PI / 6, 0, Math.PI * 2);
        ctx.stroke();

        // Orbital Cargo Pod
        const podAngle = angle * 2;
        const px = centerX + Math.cos(podAngle) * radius * 1.3 * Math.cos(Math.PI / 6) - Math.sin(podAngle) * radius * 0.7 * Math.sin(Math.PI / 6);
        const py = centerY + Math.cos(podAngle) * radius * 1.3 * Math.sin(Math.PI / 6) + Math.sin(podAngle) * radius * 0.7 * Math.cos(Math.PI / 6);
        
        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.arc(px, py, 4, 0, Math.PI * 2);
        ctx.fill();

        // Dynamic coordinate readout indicator
        if (interactive && Math.hypot(mouseX - px, mouseY - py) < 80) {
          ctx.strokeStyle = '#ea580c';
          ctx.setLineDash([2, 2]);
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(mouseX, mouseY);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = '#ea580c';
          ctx.font = '9px monospace';
          ctx.fillText(`T_DIST: ${(radius * 2.4).toFixed(1)}K KM`, px + 8, py - 4);
        }

      } else if (mode === 'starship') {
        // Starship flying high speed flight thrust
        angle += 0.05;
        const centerX = width * 0.45;
        const centerY = height * 0.5;

        // Thrust fire flairs
        const flameLength = 80 + Math.sin(angle * 4) * 20;
        const gradFlame = ctx.createLinearGradient(centerX - 10, centerY, centerX - 10 - flameLength, centerY);
        gradFlame.addColorStop(0, 'rgba(255, 255, 255, 1)');
        gradFlame.addColorStop(0.2, 'rgba(249, 115, 22, 0.9)');
        gradFlame.addColorStop(0.6, 'rgba(239, 68, 68, 0.5)');
        gradFlame.addColorStop(1, 'rgba(124, 58, 237, 0)');

        ctx.fillStyle = gradFlame;
        ctx.beginPath();
        ctx.moveTo(centerX - 10, centerY - 15);
        ctx.lineTo(centerX - 15 - flameLength, centerY + (Math.random() - 0.5) * 10);
        ctx.lineTo(centerX - 10, centerY + 15);
        ctx.closePath();
        ctx.fill();

        // Starship body silhouette
        ctx.fillStyle = '#334155'; // Dark stainless steel structure
        ctx.beginPath();
        ctx.moveTo(centerX - 10, centerY - 18);
        ctx.lineTo(centerX + 60, centerY - 18);
        ctx.lineTo(centerX + 90, centerY); // Nose cone apex
        ctx.lineTo(centerX + 60, centerY + 18);
        ctx.lineTo(centerX - 10, centerY + 18);
        ctx.closePath();
        ctx.fill();

        // Details highlights
        ctx.fillStyle = '#e2e8f0'; // Metallic panel
        ctx.beginPath();
        ctx.moveTo(centerX + 15, centerY - 18);
        ctx.lineTo(centerX + 58, centerY - 18);
        ctx.lineTo(centerX + 78, centerY);
        ctx.lineTo(centerX + 58, centerY + 18);
        ctx.lineTo(centerX + 15, centerY + 18);
        ctx.closePath();
        ctx.fill();

        // Dark wing flap structures
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.moveTo(centerX - 8, centerY - 18);
        ctx.lineTo(centerX - 18, centerY - 32);
        ctx.lineTo(centerX - 5, centerY - 18);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(centerX - 8, centerY + 18);
        ctx.lineTo(centerX - 18, centerY + 32);
        ctx.lineTo(centerX - 5, centerY + 18);
        ctx.closePath();
        ctx.fill();

        // Front nose small flaps
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.moveTo(centerX + 65, centerY - 18);
        ctx.lineTo(centerX + 60, centerY - 24);
        ctx.lineTo(centerX + 72, centerY - 12);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(centerX + 65, centerY + 18);
        ctx.lineTo(centerX + 60, centerY + 24);
        ctx.lineTo(centerX + 72, centerY + 12);
        ctx.closePath();
        ctx.fill();

        // Engine thrust smoke rings
        ctx.strokeStyle = `rgba(147, 197, 253, ${0.1 + Math.sin(angle) * 0.05})`;
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 3; i++) {
          const ringX = centerX - 30 - (i * 45) - (angle * 2.5) % 45;
          ctx.beginPath();
          ctx.ellipse(ringX, centerY, 8 + i * 4, 15 + i * 8, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Starlink Grid pattern background overlay
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.03)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i < width; i += 50) {
          ctx.moveTo(i, 0);
          ctx.lineTo(i, height);
        }
        for (let j = 0; j < height; j += 50) {
          ctx.moveTo(0, j);
          ctx.lineTo(width, j);
        }
        ctx.stroke();
      } else {
        // Minimalist Ambient Starfield logic with mouse glow
        if (interactive && mouseX && mouseY) {
          const glowGrad = ctx.createRadialGradient(mouseX, mouseY, 0, mouseX, mouseY, 150);
          glowGrad.addColorStop(0, 'rgba(249, 115, 22, 0.08)');
          glowGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');
          ctx.fillStyle = glowGrad;
          ctx.beginPath();
          ctx.arc(mouseX, mouseY, 150, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      if (interactive) {
        canvas.removeEventListener('mousemove', handleMouseMove);
      }
    };
  }, [mode, interactive]);

  return (
    <canvas 
      ref={canvasRef} 
      className="w-full h-full block cursor-crosshair opacity-90 transition-opacity duration-300"
      id={`space-canvas-${mode}`}
    />
  );
}
