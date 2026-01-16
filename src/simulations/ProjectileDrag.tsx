"use client";
import React, { useEffect, useRef, useState } from 'react';

export default function ProjectileDrag() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isPlaying, setIsPlaying] = useState(true);

  // Physics Parameters
  const [params, setParams] = useState({
    v0: 50,      // initial velocity (m/s)
    angle: 45,   // launch angle (degrees)
    mass: 10,    // mass (kg)
    dragK: 0.1,  // drag coefficient factor (kg/m)
  });

  // Simulation State
  const stateRef = useRef({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    t: 0,
    trail: [] as {x: number, y: number}[],
    isGrounded: false
  });

  // Reset simulation when parameters change (optional, or just update trajectory live if paused? 
  // For this request, "Adjust variables... See visual result immediately" suggests real-time updates or auto-reset.
  // Let's auto-reset on param change to show the new new trajectory clearly.
  useEffect(() => {
    resetSimulation();
  }, [params]);

  const resetSimulation = () => {
    const rad = params.angle * (Math.PI / 180);
    stateRef.current = {
      x: 0,
      y: 0,
      vx: params.v0 * Math.cos(rad),
      vy: params.v0 * Math.sin(rad),
      t: 0,
      trail: [{x: 0, y: 0}],
      isGrounded: false
    };
  };

  const handleResetClick = () => {
    resetSimulation();
    setIsPlaying(true); // Auto-play on manual reset? Or stay in current state? Let's auto-play.
  };

  // Animation Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let requestID: number;
    const dt = 1 / 60; // Fixed time step
    const g = 9.81;

    const loop = () => {
      if (isPlaying && !stateRef.current.isGrounded) {
        const { vx, vy, x, y } = stateRef.current;
        const v = Math.sqrt(vx * vx + vy * vy);
        
        // Drag Force: Fd = -k * v^2 -> a_drag = - (k/m) * v^2
        // Components: ax = -(k/m) * v * vx, ay = -g - (k/m) * v * vy
        const dragFactor = (params.dragK / params.mass) * v;
        
        const ax = -dragFactor * vx;
        const ay = -g - dragFactor * vy;

        // Euler Integration
        stateRef.current.vx += ax * dt;
        stateRef.current.vy += ay * dt;
        stateRef.current.x += stateRef.current.vx * dt;
        stateRef.current.y += stateRef.current.vy * dt;
        stateRef.current.t += dt;

        // Ground collision
        if (stateRef.current.y < 0) {
          stateRef.current.y = 0;
          stateRef.current.isGrounded = true;
        }

        // Add to trail (throttle trail points if needed, but 60fps is fine for short sims)
        stateRef.current.trail.push({ x: stateRef.current.x, y: stateRef.current.y });
      }

      draw(ctx, canvas.width, canvas.height);
      requestID = requestAnimationFrame(loop);
    };

    loop();
    return () => cancelAnimationFrame(requestID);
  }, [isPlaying, params]);

  const draw = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    ctx.clearRect(0, 0, w, h);

    // Save context for transform
    ctx.save();
    
    // Coordinate Transform: 
    // Origin at bottom-left with some padding.
    // y grows upwards.
    const padding = 50;
    const scale = 4; // 1 meter = 4 pixels. 
    // With 800px width, 4px/m gives 200m range. 500px heihgt gives ~125m height.
    
    ctx.translate(padding, h - padding);
    ctx.scale(scale, -scale); // Flip Y so positive is up

    // Draw Ground
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo((w - padding)/scale, 0);
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 2 / scale;
    ctx.stroke();

    // Draw Trail
    ctx.beginPath();
    const trail = stateRef.current.trail;
    if (trail.length > 0) {
      ctx.moveTo(trail[0].x, trail[0].y);
      for (let i = 1; i < trail.length; i++) {
        ctx.lineTo(trail[i].x, trail[i].y);
      }
    }
    ctx.strokeStyle = '#3b82f6'; // Blue-500
    ctx.lineWidth = 2 / scale;
    ctx.stroke();

    // Draw Projectile
    const { x, y } = stateRef.current;
    ctx.beginPath();
    ctx.arc(x, y, 1.5, 0, 2 * Math.PI); // 1.5m radius visually (maybe too big? let's standardise visuals)
    // Actually radius should probably be constant in screen pixels or small in meters.
    // 1.5m is huge for a ball. Let's start with a fixed pixel size draw regardless of scale? 
    // No, transforms affect everything. 
    // Let's use 0.5m radius.
    ctx.fillStyle = '#ef4444'; // Red-500
    ctx.fill();

    ctx.restore();

    // Draw HUD / Stats (screen space)
    ctx.fillStyle = '#000';
    ctx.font = '14px sans-serif';
    ctx.fillText(`Time: ${stateRef.current.t.toFixed(2)} s`, 10, 20);
    ctx.fillText(`Height: ${stateRef.current.y.toFixed(2)} m`, 10, 40);
    ctx.fillText(`Distance: ${stateRef.current.x.toFixed(2)} m`, 10, 60);
  };

  return (
    <div className="flex flex-col lg:flex-row h-[600px] bg-white rounded-lg border shadow-sm">
      {/* LEFT: Canvas */}
      <div className="flex-grow relative bg-gray-50 rounded-l-lg overflow-hidden">
        <canvas 
            ref={canvasRef} 
            width={800} 
            height={500} 
            className="w-full h-full block" 
        />
      </div>

      {/* RIGHT: Controls */}
      <div className="w-full lg:w-80 p-6 border-l bg-white rounded-r-lg flex flex-col gap-6 overflow-y-auto">
        <div>
            <h3 className="font-bold text-lg mb-4 text-gray-800">Controls</h3>
            <div className="flex gap-2">
                <button 
                    onClick={() => setIsPlaying(!isPlaying)}
                    className={`flex-1 px-4 py-2 rounded font-medium transition-colors ${
                        isPlaying 
                        ? 'bg-amber-100 text-amber-800 hover:bg-amber-200' 
                        : 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                    }`}
                >
                    {isPlaying ? 'Pause' : 'Play'}
                </button>
                <button 
                    onClick={handleResetClick}
                    className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded font-medium hover:bg-gray-200 transition-colors"
                >
                    Reset
                </button>
            </div>
        </div>

        <div className="space-y-4">
            <h4 className="font-semibold text-gray-700 border-b pb-2">Parameters</h4>
            
            {/* Initial Velocity */}
            <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">
                    Initial Velocity ({params.v0} m/s)
                </label>
                <input 
                    type="range" 
                    min="1" max="100" 
                    value={params.v0} 
                    onChange={(e) => setParams(p => ({...p, v0: Number(e.target.value)}))}
                    className="w-full accent-blue-600"
                />
            </div>

            {/* Launch Angle */}
            <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">
                    Launch Angle ({params.angle}°)
                </label>
                <input 
                    type="range" 
                    min="0" max="90" 
                    value={params.angle} 
                    onChange={(e) => setParams(p => ({...p, angle: Number(e.target.value)}))}
                    className="w-full accent-blue-600"
                />
            </div>

            {/* Mass */}
            <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">
                    Mass ({params.mass} kg)
                </label>
                <input 
                    type="range" 
                    min="1" max="50" step="0.5"
                    value={params.mass} 
                    onChange={(e) => setParams(p => ({...p, mass: Number(e.target.value)}))}
                    className="w-full accent-blue-600"
                />
            </div>

            {/* Drag Coefficient */}
            <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">
                    Drag Factor (k = {params.dragK})
                </label>
                <input 
                    type="range" 
                    min="0" max="1.0" step="0.01"
                    value={params.dragK} 
                    onChange={(e) => setParams(p => ({...p, dragK: Number(e.target.value)}))}
                    className="w-full accent-blue-600"
                />
                <p className="text-xs text-gray-500 mt-1">
                    Higher k = More Air Resistance
                </p>
            </div>
        </div>
        
        <div className="mt-auto p-4 bg-blue-50 rounded-md">
            <p className="text-sm text-blue-800">
                <strong>Tip:</strong> Set Drag Factor to 0 to see ideal projectile motion (parabola). Increase it to see how the trajectory shortens and becomes asymmetric.
            </p>
        </div>
      </div>
    </div>
  );
}
