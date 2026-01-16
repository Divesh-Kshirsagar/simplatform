"use client";
import React, { useEffect, useRef, useState } from 'react';

export default function OrbitalMechanicsSim() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  
  // Physics Parameters
  const [params, setParams] = useState({
    G: 0.5, // Gravitational Constant scaling factor
    starMass: 1000,
    planetInitV: 4, // Initial tangential velocity
  });

  // Simulation State
  const stateRef = useRef({
    x: 200, // Relative to center
    y: 0,
    vx: 0,
    vy: 4,
    trail: [] as {x: number, y: number}[],
  });

  // Reset state when params change excessively or on demand
  const resetSimulation = () => {
    stateRef.current = {
      x: 200,
      y: 0,
      vx: 0,
      vy: params.planetInitV,
      trail: [],
    };
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false }); // Optimization
    if (!ctx) return;

    let requestID: number;
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;

    const loop = () => {
      // Clear background
      ctx.fillStyle = '#111827'; // Dark background (gray-900)
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      if (isPlaying) {
        const { x, y, vx, vy } = stateRef.current;
        const r2 = x * x + y * y;
        const r = Math.sqrt(r2);
        
        // F = G*M*m/r^2. a = F/m = G*M/r^2
        // Vector direction is (-x, -y) / r
        // ax = (G*M / r^2) * (-x / r) = -G*M*x / r^3
        
        const forceMag = (params.G * params.starMass) / r2;
        const ax = -forceMag * (x / r);
        const ay = -forceMag * (y / r);

        // Update Velocity (Semi-Implicit Euler)
        stateRef.current.vx += ax;
        stateRef.current.vy += ay;

        // Update Position
        stateRef.current.x += stateRef.current.vx;
        stateRef.current.y += stateRef.current.vy;

        // Trail Logic
        if (stateRef.current.trail.length > 200) {
          stateRef.current.trail.shift();
        }
        if (requestID % 3 === 0) { // Add point every 3 frames to save perf
            stateRef.current.trail.push({ x: stateRef.current.x, y: stateRef.current.y });
        }
      }

      // DRAW
      // 1. Trail
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(100, 200, 255, 0.3)';
      ctx.lineWidth = 2;
      const trail = stateRef.current.trail;
      if (trail.length > 0) {
          ctx.moveTo(centerX + trail[0].x, centerY + trail[0].y);
          for (let i = 1; i < trail.length; i++) {
              ctx.lineTo(centerX + trail[i].x, centerY + trail[i].y);
          }
      }
      ctx.stroke();

      // 2. Star
      ctx.beginPath();
      ctx.fillStyle = '#FDB813'; // Sun yellow
      ctx.arc(centerX, centerY, 20, 0, Math.PI * 2);
      ctx.fill();
      // Star Glow
      const gradient = ctx.createRadialGradient(centerX, centerY, 20, centerX, centerY, 60);
      gradient.addColorStop(0, 'rgba(253, 184, 19, 0.5)');
      gradient.addColorStop(1, 'rgba(253, 184, 19, 0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(centerX, centerY, 60, 0, Math.PI * 2);
      ctx.fill();

      // 3. Planet
      ctx.beginPath();
      ctx.fillStyle = '#60A5FA'; // Blue-400
      ctx.arc(centerX + stateRef.current.x, centerY + stateRef.current.y, 8, 0, Math.PI * 2);
      ctx.fill();

      requestID = requestAnimationFrame(loop);
    };

    loop();
    return () => cancelAnimationFrame(requestID);
  }, [isPlaying, params.G, params.starMass]); 

  return (
    <div className="flex flex-col lg:flex-row h-[600px] bg-slate-900 rounded-lg border border-slate-700 text-slate-100 overflow-hidden">
      {/* LEFT: Canvas */}
      <div className="flex-grow relative bg-slate-950">
        <canvas ref={canvasRef} width={800} height={600} className="w-full h-full block" />
        
        {/* Overlay Controls */}
        <div className="absolute top-4 left-4 flex gap-2">
            <button
                onClick={() => setIsPlaying(!isPlaying)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 rounded-md font-medium text-sm transition-colors"
            >
                {isPlaying ? 'Pause' : 'Play'}
            </button>
            <button
                onClick={resetSimulation}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-md font-medium text-sm transition-colors"
            >
                Reset
            </button>
        </div>
      </div>

      {/* RIGHT: Controls */}
      <div className="w-full lg:w-80 p-6 border-l border-slate-700 bg-slate-900 overflow-y-auto">
        <h3 className="font-bold mb-6 text-xl text-indigo-400">Orbital Controls</h3>
        
        <div className="space-y-6">
            <div>
                <label className="block text-sm font-medium mb-2 text-slate-300">
                    Star Mass: {params.starMass}
                </label>
                <input 
                    type="range" 
                    min="100" 
                    max="2000" 
                    step="50"
                    value={params.starMass} 
                    onChange={(e) => setParams(p => ({...p, starMass: Number(e.target.value)}))}
                    className="w-full accent-indigo-500 h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer"
                />
            </div>

            <div>
                <label className="block text-sm font-medium mb-2 text-slate-300">
                    Gravity Constant (G): {params.G.toFixed(2)}
                </label>
                <input 
                    type="range" 
                    min="0.1" 
                    max="2.0" 
                    step="0.1"
                    value={params.G} 
                    onChange={(e) => setParams(p => ({...p, G: Number(e.target.value)}))}
                    className="w-full accent-indigo-500 h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer"
                />
            </div>

            <div>
                <label className="block text-sm font-medium mb-2 text-slate-300">
                    Initial Velocity: {params.planetInitV}
                    <span className="block text-xs text-slate-500 mt-1">(Applied on Reset)</span>
                </label>
                <input 
                    type="range" 
                    min="1" 
                    max="10" 
                    step="0.5"
                    value={params.planetInitV} 
                    onChange={(e) => setParams(p => ({...p, planetInitV: Number(e.target.value)}))}
                    className="w-full accent-indigo-500 h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer"
                />
            </div>
        </div>

        <div className="mt-8 p-4 bg-slate-800 rounded-lg text-sm text-slate-400">
            <h4 className="font-semibold text-slate-300 mb-2">Instructions</h4>
            <ul className="list-disc list-inside space-y-1">
                <li>Adjust <strong>Star Mass</strong> to change the gravitational pull.</li>
                <li><strong>Reset</strong> to apply the new Initial Velocity.</li>
                <li>Try to create a stable circular orbit!</li>
            </ul>
        </div>
      </div>
    </div>
  );
}
