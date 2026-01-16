"use client";

import React, { useEffect, useRef, useState, useCallback } from 'react';

// 1. Define the Physics State Interface (Mutable stuff)
interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
}

interface SimState {
  particles: Particle[];
  width: number; // Container width based on volume
  height: number;
  pressure: number; // Instantaneous pressure (impulse on walls)
  accumulatedImpulse: number;
  frameCount: number;
  lastTemperature: number;
}

export default function IdealGasLaw() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number | undefined>(undefined);
  const [isPlaying, setIsPlaying] = useState(true);

  // 2. Define User Parameters (Things controlled by sliders)
  const [params, setParams] = useState({
    temperature: 300, // Kelvin
    volume: 50,       // 10-100% of max width
    particleCount: 50, // 10-200
  });

  // Observables for UI
  const [observables, setObservables] = useState({
    pressure: 0,
  });

  // 3. Mutable Physics State (Not triggers re-renders)
  const stateRef = useRef<SimState>({
    particles: [],
    width: 0,
    height: 0,
    pressure: 0,
    accumulatedImpulse: 0,
    frameCount: 0,
    lastTemperature: 300,
  });

  const MAX_SPEED_BASE = 2; // Base speed factor

  // Initialize/Reset particles
  const initParticles = useCallback((count: number, temp: number, w: number, h: number) => {
    const newParticles: Particle[] = [];
    const speedScale = Math.sqrt(temp / 300); // Normalize to 300K

    for (let i = 0; i < count; i++) {
        // Random position within initial bounds
        const radius = 4;
        const x = Math.random() * (w - 2 * radius) + radius;
        const y = Math.random() * (h - 2 * radius) + radius;
        
        // Velocity based on temperature
        const angle = Math.random() * 2 * Math.PI;
        const speed = (Math.random() * 0.5 + 0.5) * MAX_SPEED_BASE * speedScale;
        
        newParticles.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            radius,
            color: '#60a5fa' // Blue-400 (lighter for dark theme)
        });
    }
    return newParticles;
  }, []);

  // Helper to reset simulation when params change or reset button clicked
  const resetSimulation = useCallback(() => {
    if (!canvasRef.current) return;
    const { width, height } = canvasRef.current;
    
    // Calculate container width from volume %
    const containerWidth = (width * params.volume) / 100;

    stateRef.current.width = containerWidth;
    stateRef.current.height = height;
    stateRef.current.lastTemperature = params.temperature;
    stateRef.current.accumulatedImpulse = 0;
    stateRef.current.frameCount = 0;
    stateRef.current.particles = initParticles(
        params.particleCount, 
        params.temperature, 
        containerWidth, 
        height
    );
     // Reset observables
    setObservables({ pressure: 0 });

  }, [params.particleCount, params.temperature, params.volume, initParticles]);


  // Effect to handle dynamic parameter changes without full reset if possible
  // For this sim, changing N or T or V might need different handling
  // But to keep it simple and strictly match the template's "resetSimulation" pattern mostly:
  // We'll detect what changed.
  // Actually the template suggests `resetSimulation` runs on `params` change. 
  // For gas law, "reseting" positions on every slider move is annoying. 
  // Let's modify stateRef in place for smooth transitions if we can, or just reset if tricky.
  // The requirement says "Reset... when params change or reset button clicked" - but usually smooth updates are better.
  // Let's try to be smart.
  useEffect(() => {
      // If Temperature changed, scale velocities
      const currentTemp = stateRef.current.lastTemperature;
      if (Math.abs(currentTemp - params.temperature) > 0.1) {
          const scale = Math.sqrt(params.temperature / currentTemp);
          stateRef.current.particles.forEach(p => {
              p.vx *= scale;
              p.vy *= scale;
          });
          stateRef.current.lastTemperature = params.temperature;
      }

      // If Volume changed, update width constraint
      if (canvasRef.current) {
          const newWidth = (canvasRef.current.width * params.volume) / 100;
          stateRef.current.width = newWidth;
          // Push particles inside if they are now outside
          stateRef.current.particles.forEach(p => {
              if (p.x + p.radius > newWidth) {
                  p.x = newWidth - p.radius;
                  p.vx = -Math.abs(p.vx);
              }
          });
      }

      // If Particle count changed, add/remove
      const currentCount = stateRef.current.particles.length;
      if (currentCount !== params.particleCount) {
          const diff = params.particleCount - currentCount;
          if (diff > 0) {
              // Add
               const speedScale = Math.sqrt(params.temperature / 300);
               const w = stateRef.current.width || 400;
               const h = stateRef.current.height || 500;
               for(let i=0; i<diff; i++) {
                   const radius = 4;
                   stateRef.current.particles.push({
                       x: Math.random() * (w - 2 * radius) + radius,
                       y: Math.random() * (h - 2 * radius) + radius,
                       vx: (Math.random() - 0.5) * 2 * MAX_SPEED_BASE * speedScale,
                       vy: (Math.random() - 0.5) * 2 * MAX_SPEED_BASE * speedScale,
                       radius,
                       color: '#60a5fa'
                   });
               }
          } else {
              // Remove
              stateRef.current.particles.splice(diff); // negative splice removes from end? No, splice(start, deleteCount). 
              // splice(targetIndex, removeCount) -> we want to remove from end.
              // current length 50, target 40. diff = -10. 
              // particles.splice(40, 10).
              stateRef.current.particles.splice(params.particleCount, -diff);
          }
      }

  }, [params.temperature, params.volume, params.particleCount]);

  // Initial load reset
  useEffect(() => {
     // We need to set initial width/height correctly once canvas is mounted
     if (canvasRef.current) {
         stateRef.current.height = canvasRef.current.height;
         stateRef.current.width = (canvasRef.current.width * params.volume) / 100;
         // Only init if empty (initial load)
         if (stateRef.current.particles.length === 0) {
             stateRef.current.particles = initParticles(params.particleCount, params.temperature, stateRef.current.width, stateRef.current.height);
         }
     }
  }, []); // Run once on mount? or rely on the loop to pick it up? 
  // Actually, better to just rely on the existing resetSimulation logic but maybe debounce it?
  // Let's stick to the prompt's structure: "Trigger reset when parameters change (optional)"
  // I implemented a smooth update effect above instead of full reset.

  const draw = useCallback((ctx: CanvasRenderingContext2D, w: number, h: number) => {
    // Fill Background (Dark)
    ctx.fillStyle = '#111827'; // gray-900
    ctx.fillRect(0, 0, w, h);
    
    // Draw Container
    const containerW = stateRef.current.width;
    const containerH = stateRef.current.height; 
    
    // Draw Grid (Optional visualization of space)
    ctx.strokeStyle = '#1f2937'; // gray-800
    ctx.lineWidth = 1;

    // Container Background (Darker inside)
    ctx.fillStyle = '#030712'; // gray-950
    ctx.fillRect(0, 0, containerW, h);
    
    // Container Border
    ctx.strokeStyle = '#4b5563'; // gray-600
    ctx.lineWidth = 4;
    ctx.strokeRect(0, 0, containerW, h);

    // Piston/Wall Visual
    ctx.fillStyle = '#4b5563'; // gray-600
    ctx.fillRect(containerW, 0, 10, h);

    // Draw Particles
    stateRef.current.particles.forEach(p => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
    });
  }, []);

  // Animation Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false }); // Optimization
    if (!ctx) return;

    const loop = () => {
      if (isPlaying) {
        const state = stateRef.current;
        const width = state.width;
        const height = state.height;

        state.particles.forEach(p => {
            p.x += p.vx;
            p.y += p.vy;

            // Boundary Checks (Elastic Collisions)
            // Left (x=0)
            if (p.x - p.radius < 0) {
                p.x = p.radius;
                p.vx = -p.vx;
                state.accumulatedImpulse += Math.abs(2 * p.vx); // Impulse = change in momentum (mass=1)
            }
            // Right (x=width)
            if (p.x + p.radius > width) {
                p.x = width - p.radius;
                p.vx = -p.vx;
                state.accumulatedImpulse += Math.abs(2 * p.vx);
            }
            // Top (y=0)
            if (p.y - p.radius < 0) {
                p.y = p.radius;
                p.vy = -p.vy;
                state.accumulatedImpulse += Math.abs(2 * p.vy);
            }
            // Bottom (y=height)
            if (p.y + p.radius > height) {
                p.y = height - p.radius;
                p.vy = -p.vy;
                state.accumulatedImpulse += Math.abs(2 * p.vy);
            }
        });
        
        // Pressure calc: Average Impulse per frame over time window? 
        // Let's just accumulate and average every 60 frames to be stable.
        state.frameCount++;
        if (state.frameCount > 30) {
            // Pressure = Force / Area. Force = Impulse / Time. 
            // Here "Area" is perimeter in 2D or just related to boundary length? 
            // In 2D, P = Force / Length of boundary.
            // Boundary Length = 2*width + 2*height.
            const boundaryLen = 2 * (width + height);
            const force = state.accumulatedImpulse / 30; // Impulse per frame (avg)
            // Assuming mass=1, pure kinematic pressure.
            const pressureVal = force / boundaryLen;
            
            // Update UI less frequently
            setObservables(prev => ({ ...prev, pressure: pressureVal * 100 })); // Scale for readability
            
            state.accumulatedImpulse = 0;
            state.frameCount = 0;
        }

      }
      
      // DRAW
      draw(ctx, canvas.width, canvas.height);
      requestRef.current = requestAnimationFrame(loop);
    };

    requestRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(requestRef.current!);
  }, [isPlaying, draw]); // Removed resetSimulation from dependency to avoid loop recreate on params change if we handle smoothly

  return (
    <div className="flex flex-col lg:flex-row h-[600px] bg-gray-950 rounded-xl border border-gray-800 shadow-xl ring-1 ring-white/10 overflow-hidden text-gray-200">
      {/* LEFT: Canvas */}
      <div className="flex-grow relative bg-gray-900 flex items-center justify-center"> 
        {/* Centered canvas container if needed, but here we fill */}
        <canvas 
          ref={canvasRef} 
          width={800} 
          height={500} 
          className="w-full h-full block object-contain" 
        />
        {/* Overlay Controls */}
        <div className="absolute top-4 left-4 flex gap-2">
           <button 
             onClick={() => setIsPlaying(!isPlaying)}
             className="px-4 py-2 bg-gray-800/90 backdrop-blur shadow rounded-md font-semibold hover:bg-gray-700 text-sm border border-gray-700"
           >
             {isPlaying ? 'Pause' : 'Play'}
           </button>
           <button 
             onClick={() => {
                 setParams({ temperature: 300, volume: 50, particleCount: 50 });
                 // Force immediate reset via state ref if needed, but effect handles it
                 // We might need to manually trigger a hard reset if smooth transition isn't desired for "Reset"
                 stateRef.current.particles = initParticles(50, 300, 400, 500);
             }}
             className="px-4 py-2 bg-gray-800/90 backdrop-blur shadow rounded-md font-semibold hover:bg-gray-700 text-sm text-red-400 border border-gray-700"
           >
             Reset Simulation
           </button>
        </div>
      </div>

      {/* RIGHT: Controls */}
      <div className="w-full lg:w-80 p-6 border-l border-gray-800 bg-gray-950 flex flex-col gap-6 overflow-y-auto">
        <div>
          <h3 className="font-bold text-lg text-white">Ideal Gas Law</h3>
          <p className="text-gray-400 text-sm">PV = nRT. Adjust T, V, and n to see how Pressure changes.</p>
        </div>
        
        <div className="space-y-6">
           {/* Temperature */}
           <div className="space-y-1">
              <div className="flex justify-between text-sm">
                <label className="font-medium text-gray-300">Temperature (T)</label>
                <span className="text-gray-400 font-mono">{params.temperature} K</span>
              </div>
              <input 
                  type="range" 
                  min="50" max="600" step="10"
                  value={params.temperature} 
                  onChange={(e) => setParams(p => ({...p, temperature: Number(e.target.value)}))} 
                  className="w-full h-2 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-red-500"
              />
              <div className="flex justify-between text-xs text-gray-500 font-mono">
                  <span>50 K</span>
                  <span>600 K</span>
              </div>
           </div>

           {/* Volume */}
           <div className="space-y-1">
              <div className="flex justify-between text-sm">
                <label className="font-medium text-gray-300">Volume (V)</label>
                <span className="text-gray-400 font-mono">{params.volume}%</span>
              </div>
              <input 
                  type="range" 
                  min="20" max="100" step="1"
                  value={params.volume} 
                  onChange={(e) => setParams(p => ({...p, volume: Number(e.target.value)}))} 
                  className="w-full h-2 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
              />
              <div className="flex justify-between text-xs text-gray-500 font-mono">
                  <span>20%</span>
                  <span>100%</span>
              </div>
           </div>

           {/* Particles */}
           <div className="space-y-1">
              <div className="flex justify-between text-sm">
                <label className="font-medium text-gray-300">Particles (n)</label>
                <span className="text-gray-400 font-mono">{params.particleCount}</span>
              </div>
              <input 
                  type="range" 
                  min="10" max="300" step="10"
                  value={params.particleCount} 
                  onChange={(e) => setParams(p => ({...p, particleCount: Number(e.target.value)}))} 
                  className="w-full h-2 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-purple-500"
              />
              <div className="flex justify-between text-xs text-gray-500 font-mono">
                  <span>10</span>
                  <span>300</span>
              </div>
           </div>
        </div>

        <div className="mt-auto bg-slate-900/50 p-4 rounded-lg text-sm border border-slate-800 text-slate-300">
           <h4 className="font-semibold text-white mb-2">Live Monitor</h4>
           <div className="flex justify-between mb-1">
               <span className="text-slate-400">Pressure (P):</span>
               <span className="font-mono font-bold text-emerald-400">{observables.pressure.toFixed(2)} atm</span>
           </div>
           <p className="text-xs text-slate-500 mt-2">
             Observing real-time pressure from particle collisions with container walls.
             <br/>
             Theoretical P ∝ (n * T) / V
           </p>
        </div>
      </div>
    </div>
  );
}
