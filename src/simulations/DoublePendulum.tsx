"use client";
import React, { useEffect, useRef, useState } from 'react';

// RK4 Integrator for Double Pendulum
// State vector: [theta1, omega1, theta2, omega2]
type State = [number, number, number, number];

export default function DoublePendulum() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  
  // Physics Parameters
  const [params, setParams] = useState({
    m1: 10,   // Mass 1 (kg)
    m2: 10,   // Mass 2 (kg)
    l1: 150,  // Length 1 (pixels/units)
    l2: 150,  // Length 2 (pixels/units)
    g: 1,     // Gravity (arbitrary units for visual feel)
    trace: true, // Show trail
  });

  // Mutable State
  const stateRef = useRef<State>([Math.PI / 2, 0, Math.PI / 2, 0]);
  const trailRef = useRef<{x: number, y: number}[]>([]);

  // Derivatives function for RK4
  const getDerivatives = (state: State, p: typeof params): State => {
    const [t1, w1, t2, w2] = state;
    const { m1, m2, l1, l2, g } = p;
    
    const num1 = -g * (2 * m1 + m2) * Math.sin(t1);
    const num2 = -m2 * g * Math.sin(t1 - 2 * t2);
    const num3 = -2 * Math.sin(t1 - t2) * m2 * (w2 * w2 * l2 + w1 * w1 * l1 * Math.cos(t1 - t2));
    const den1 = l1 * (2 * m1 + m2 - m2 * Math.cos(2 * t1 - 2 * t2));
    
    const dw1 = (num1 + num2 + num3) / den1;

    const num4 = 2 * Math.sin(t1 - t2);
    const num5 = w1 * w1 * l1 * (m1 + m2);
    const num6 = g * (m1 + m2) * Math.cos(t1);
    const num7 = w2 * w2 * l2 * m2 * Math.cos(t1 - t2);
    const den2 = l2 * (2 * m1 + m2 - m2 * Math.cos(2 * t1 - 2 * t2));

    const dw2 = (num4 * (num5 + num6 + num7)) / den2;

    return [w1, dw1, w2, dw2];
  };

  const rk4Step = (dt: number) => {
    const state = stateRef.current;
    
    const k1 = getDerivatives(state, params);
    
    const stateK2: State = [
        state[0] + k1[0] * dt * 0.5,
        state[1] + k1[1] * dt * 0.5,
        state[2] + k1[2] * dt * 0.5,
        state[3] + k1[3] * dt * 0.5
    ];
    const k2 = getDerivatives(stateK2, params);

    const stateK3: State = [
        state[0] + k2[0] * dt * 0.5,
        state[1] + k2[1] * dt * 0.5,
        state[2] + k2[2] * dt * 0.5,
        state[3] + k2[3] * dt * 0.5
    ];
    const k3 = getDerivatives(stateK3, params);

    const stateK4: State = [
        state[0] + k3[0] * dt,
        state[1] + k3[1] * dt,
        state[2] + k3[2] * dt,
        state[3] + k3[3] * dt
    ];
    const k4 = getDerivatives(stateK4, params);

    stateRef.current = [
        state[0] + (dt / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]),
        state[1] + (dt / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]),
        state[2] + (dt / 6) * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]),
        state[3] + (dt / 6) * (k1[3] + 2 * k2[3] + 2 * k3[3] + k4[3]),
    ];
  };

  const reset = () => {
    stateRef.current = [Math.PI / 2, 0, Math.PI / 2, 0];
    trailRef.current = [];
    setIsPlaying(false);
    // Force a re-draw effectively by briefly toggling play or just relying on the next frame if logic allows
    // Ideally we should manually trigger draw here if paused, but effect dependency handles it if we toggle play or just wait for next potential loop
    // Let's manually draw one frame
    const canvas = canvasRef.current;
    if(canvas) {
        const ctx = canvas.getContext('2d');
        if(ctx) draw(ctx, canvas.width, canvas.height);
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let requestID: number;
    
    const loop = () => {
      if (isPlaying) {
        // Run physics multiple times per frame for stability/speed check? 
        // Single step per frame is fine for 60fps unless dt is huge.
        // Let's use dt = 0.5 for reasonable speed with this scaling
        rk4Step(0.2); 
      }
      
      draw(ctx, canvas.width, canvas.height);
      requestID = requestAnimationFrame(loop);
    };
    
    loop();
    return () => cancelAnimationFrame(requestID);
  }, [isPlaying, params]);

  const draw = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    // Clear with semi-transparent, or full clear?
    // User wants a trail. We can handle trail by storing points or by not fully clearing.
    // Storing points is cleaner for "reset".
    
    ctx.clearRect(0, 0, w, h);
    
    // Center point
    const cx = w / 2;
    const cy = h / 3;

    const [t1, , t2] = stateRef.current;
    const { l1, l2 } = params;

    const x1 = cx + l1 * Math.sin(t1);
    const y1 = cy + l1 * Math.cos(t1);

    const x2 = x1 + l2 * Math.sin(t2);
    const y2 = y1 + l2 * Math.cos(t2);

    // Update Trail
    if (isPlaying && params.trace) {
        trailRef.current.push({x: x2, y: y2});
        if (trailRef.current.length > 500) trailRef.current.shift();
    } else if (!params.trace) {
        trailRef.current = [];
    }

    // Draw Trail
    if (trailRef.current.length > 1) {
        ctx.beginPath();
        ctx.strokeStyle = '#3b82f6'; // Blue
        ctx.lineWidth = 2;
        ctx.moveTo(trailRef.current[0].x, trailRef.current[0].y);
        for(let i=1; i<trailRef.current.length; i++) {
            ctx.lineTo(trailRef.current[i].x, trailRef.current[i].y);
        }
        ctx.stroke();
    }

    // Draw Rods
    ctx.beginPath();
    ctx.strokeStyle = '#374151'; // Gray-700
    ctx.lineWidth = 3;
    ctx.moveTo(cx, cy);
    ctx.lineTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Draw Bobs
    ctx.beginPath();
    ctx.fillStyle = '#ef4444'; // Red-500
    ctx.arc(x1, y1, Math.max(5, params.m1), 0, 2 * Math.PI);
    ctx.fill();

    ctx.beginPath();
    ctx.fillStyle = '#ef4444'; // Red-500
    ctx.arc(x2, y2, Math.max(5, params.m2), 0, 2 * Math.PI);
    ctx.fill();
    
    // Draw Pivot
    ctx.beginPath();
    ctx.fillStyle = '#111827'; // Gray-900
    ctx.arc(cx, cy, 5, 0, 2 * Math.PI);
    ctx.fill();
  };

  return (
    <div className="flex flex-col lg:flex-row h-auto min-h-[600px] bg-white rounded-lg border shadow-sm">
      {/* LEFT: Canvas */}
      <div className="flex-grow relative bg-gray-50 rounded-l-lg overflow-hidden">
        <canvas 
            ref={canvasRef} 
            width={800} 
            height={600} 
            className="w-full h-full block touch-none" 
        />
        <div className="absolute top-4 left-4 space-x-2">
            <button 
                onClick={() => setIsPlaying(!isPlaying)}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 font-medium shadow-sm transition-colors"
            >
                {isPlaying ? 'Pause' : 'Play'}
            </button>
            <button 
                onClick={reset}
                className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 font-medium shadow-sm transition-colors"
            >
                Reset
            </button>
        </div>
      </div>
      
      {/* RIGHT: Controls */}
      <div className="w-full lg:w-80 p-6 border-l bg-white rounded-r-lg space-y-6 overflow-y-auto max-h-[600px]">
        <div>
            <h3 className="font-bold text-lg text-gray-900 mb-1">Configuration</h3>
            <p className="text-sm text-gray-500">Adjust the physical properties.</p>
        </div>

        <div className="space-y-4">
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Mass 1 (kg): {params.m1}</label>
                <input 
                    type="range" min="1" max="50"
                    value={params.m1} 
                    onChange={(e) => setParams(p => ({...p, m1: Number(e.target.value)}))} 
                    className="w-full accent-blue-600"
                />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Mass 2 (kg): {params.m2}</label>
                <input 
                    type="range" min="1" max="50"
                    value={params.m2} 
                    onChange={(e) => setParams(p => ({...p, m2: Number(e.target.value)}))} 
                    className="w-full accent-blue-600"
                />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Length 1 (px): {params.l1}</label>
                <input 
                    type="range" min="50" max="200"
                    value={params.l1} 
                    onChange={(e) => setParams(p => ({...p, l1: Number(e.target.value)}))} 
                    className="w-full accent-blue-600"
                />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Length 2 (px): {params.l2}</label>
                <input 
                    type="range" min="50" max="200"
                    value={params.l2} 
                    onChange={(e) => setParams(p => ({...p, l2: Number(e.target.value)}))} 
                    className="w-full accent-blue-600"
                />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Gravity (g): {params.g}</label>
                <input 
                    type="range" min="0.1" max="5" step="0.1"
                    value={params.g} 
                    onChange={(e) => setParams(p => ({...p, g: Number(e.target.value)}))} 
                    className="w-full accent-blue-600"
                />
            </div>
            <div className="flex items-center space-x-2 pt-2">
                <input 
                    type="checkbox" 
                    id="trace"
                    checked={params.trace}
                    onChange={(e) => setParams(p => ({...p, trace: e.target.checked}))}
                    className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500 border-gray-300"
                />
                <label htmlFor="trace" className="text-sm font-medium text-gray-700">Show Trail</label>
            </div>
        </div>

        <div className="p-4 bg-yellow-50 rounded-md border border-yellow-100">
            <h4 className="text-sm font-bold text-yellow-800 mb-1">Chaos Theory</h4>
            <p className="text-xs text-yellow-700 leading-relaxed">
                The double pendulum is a simple physical system that exhibits rich dynamic behavior with a strong sensitivity to initial conditions.
            </p>
        </div>
      </div>
    </div>
  );
}
