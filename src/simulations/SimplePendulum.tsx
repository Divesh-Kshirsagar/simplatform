"use client";

import React, { useEffect, useRef, useState } from 'react';

export default function SimplePendulum() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // State
  const [isPlaying, setIsPlaying] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [showVectors, setShowVectors] = useState(true);
  const [showEnergy, setShowEnergy] = useState(true);
  
  // Physics Parameters
  const [params, setParams] = useState({
    length: 200, 
    gravity: 0.5, 
    mass: 1, 
    damping: 0.995, 
  });

  // Simulation State
  const stateRef = useRef({
    theta: Math.PI / 4, 
    omega: 0,
    history: [] as {x: number, y: number}[] 
  });

  const canvasDims = { width: 800, height: 400 };

  // Helper to get bob position
  const getBobPos = (theta: number, length: number) => {
    const originX = canvasDims.width / 2;
    const originY = 50;
    return {
      x: originX + length * Math.sin(theta),
      y: originY + length * Math.cos(theta),
      originX,
      originY
    };
  };

  // Animation Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let requestID: number;

    const loop = () => {
      // Don't update physics while dragging
      if (isPlaying && !isDragging) {
        const { theta, omega, history } = stateRef.current;
        const { length, gravity, damping } = params;

        const alpha = (-1 * gravity / (length / 100)) * Math.sin(theta); 
        
        let newOmega = omega + alpha;
        newOmega *= damping;
        const newTheta = theta + newOmega;

        // Trace
        let newHistory = [...history];
        if (history.length > 50) newHistory.shift();
        const pos = getBobPos(newTheta, length);
        newHistory.push({ x: pos.x, y: pos.y });

        stateRef.current = {
          theta: newTheta,
          omega: newOmega,
          history: newHistory
        };
      }

      draw(ctx, canvasDims.width, canvasDims.height, stateRef.current.theta, stateRef.current.omega, params);
      requestID = requestAnimationFrame(loop);
    };

    loop();
    return () => cancelAnimationFrame(requestID);
  }, [isPlaying, isDragging, params, showVectors, showEnergy]);

  // Mouse Interaction Handlers
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const { theta } = stateRef.current;
    const { length } = params;
    const pos = getBobPos(theta, length);

    // Hit test (20px radius)
    const dist = Math.sqrt(Math.pow(mouseX - pos.x, 2) + Math.pow(mouseY - pos.y, 2));
    if (dist < 30) {
      setIsDragging(true);
      // Pause physics temporarily while dragging? Or just overriding position?
      // Usually user wants to "hold" it.
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDragging) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const originX = canvasDims.width / 2;
    const originY = 50;

    // Calculate angle from pivot
    const dx = mouseX - originX;
    const dy = mouseY - originY;
    let angle = Math.atan2(dx, dy); // 0 is down? No, atan2(y, x) is standard, but here we swapped.
    // Standard pendulum: 0 is straight down (positive Y).
    // dx = L sin(theta), dy = L cos(theta)
    // tan(theta) = dx/dy
    
    // Constrain angle to somewhat realistic bounds if needed, or let it swing 360
    stateRef.current.theta = angle;
    stateRef.current.omega = 0; // Reset velocity while holding
    stateRef.current.history = []; // Clear trace
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleMouseLeave = () => {
    setIsDragging(false);
  };


  // Drawing Logic
  const draw = (ctx: CanvasRenderingContext2D, width: number, height: number, theta: number, omega: number, p: typeof params) => {
    ctx.clearRect(0, 0, width, height);
    
    const { x: bobX, y: bobY, originX, originY } = getBobPos(theta, p.length);

    // 1. Draw Trace
    ctx.beginPath();
    if (stateRef.current.history.length > 1) {
        ctx.moveTo(stateRef.current.history[0].x, stateRef.current.history[0].y);
        for (let i = 1; i < stateRef.current.history.length; i++) {
            ctx.lineTo(stateRef.current.history[i].x, stateRef.current.history[i].y);
        }
        ctx.strokeStyle = 'rgba(59, 130, 246, 0.3)'; 
        ctx.lineWidth = 2;
        ctx.stroke();
    }

    // 2. Draw String
    ctx.beginPath();
    ctx.moveTo(originX, originY);
    ctx.lineTo(bobX, bobY);
    ctx.strokeStyle = window.matchMedia('(prefers-color-scheme: dark)').matches ? '#555' : '#333';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 3. Draw Pivot
    ctx.beginPath();
    ctx.arc(originX, originY, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#888';
    ctx.fill();

    // 4. Draw Vectors (Scaled down)
    if (showVectors && !isDragging) {
        const vScale = 5; // Reduced scale
        const vx = p.length * omega * Math.cos(theta);
        const vy = -p.length * omega * Math.sin(theta);
        
        // Velocity (Green) parallel to tangent
        drawArrow(ctx, bobX, bobY, bobX + vx * vScale, bobY + vy * vScale, '#10b981', 'Velocity');

        // Gravity Force (Red) down
        drawArrow(ctx, bobX, bobY, bobX, bobY + p.gravity * 50, '#ef4444', 'Gravity');
        
        // Tension (Amber) towards pivot
        // purely visual direction
        // Tension T ≈ mg cos(theta) + mv^2/L
        // We'll just draw a fixed length vector towards pivot for visualization
        const tensionLen = 40 + (p.mass * p.gravity * Math.cos(theta) * 20); 
        const tx = originX - bobX;
        const ty = originY - bobY;
        const tDist = Math.sqrt(tx*tx + ty*ty);
        drawArrow(ctx, bobX, bobY, bobX + (tx/tDist)*tensionLen, bobY + (ty/tDist)*tensionLen, '#f59e0b', 'Tension');
    }

    // 5. Draw Bob
    ctx.beginPath();
    ctx.arc(bobX, bobY, 20, 0, Math.PI * 2);
    ctx.fillStyle = isDragging ? '#60a5fa' : '#3b82f6'; // Lighter blue when dragging
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
    
    // Drag hint if static
    if (!isPlaying && !isDragging) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.font = '12px sans-serif';
        ctx.fillText("Drag me!", bobX - 25, bobY + 35);
    }

    // 6. Draw Energy Bars
    if (showEnergy) {
       drawEnergyBars(ctx, width, height, theta, omega, p);
    }
  };

  const drawEnergyBars = (ctx: CanvasRenderingContext2D, width: number, height: number, theta: number, omega: number, p: typeof params) => {
    // Determine height relative to lowest point
    // Lowest point: y = originY + L (since cos(0) = 1)
    // Current y = originY + L cos(theta)
    // h = (originY + L) - (originY + L cos(theta)) = L(1 - cos(theta))
    // Actually simpler: h is height above lowest point.
    // L(1 - cos(theta)) is correct.
    const h = p.length * (1 - Math.cos(theta));
    const v = p.length * omega;
    
    const pe = Math.abs(p.mass * p.gravity * h); // arbitrary scale
    const ke = Math.abs(0.5 * p.mass * v * v / 100); 

    const totalE = pe + ke;
    const maxBarHeight = 150;
    // Auto-scale bars so they fit nicely
    const scale =  totalE > 0 ? (maxBarHeight / Math.max(totalE, 200)) : 1;

    const barX = 20;
    const barY = height - 30;
    const barW = 15;
    const spacing = 25;

    // Helper text
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    
    // PE
    ctx.fillStyle = '#ef4444'; 
    const peH = Math.min(pe * scale, maxBarHeight);
    ctx.fillRect(barX, barY - peH, barW, peH);
    ctx.fillStyle = '#ccc';
    ctx.fillText("PE", barX + barW/2, barY + 12);

    // KE
    ctx.fillStyle = '#10b981'; 
    const keH = Math.min(ke * scale, maxBarHeight);
    ctx.fillRect(barX + spacing, barY - keH, barW, keH);
    ctx.fillStyle = '#ccc';
    ctx.fillText("KE", barX + spacing + barW/2, barY + 12);

    // Total
    ctx.fillStyle = '#3b82f6';
    const totH = Math.min(totalE * scale, maxBarHeight);
    ctx.fillRect(barX + spacing * 2, barY - totH, barW, totH);
    ctx.fillStyle = '#ccc';
    ctx.fillText("Tot", barX + spacing * 2 + barW/2, barY + 12);
  };

  const drawArrow = (ctx: CanvasRenderingContext2D, fromX: number, fromY: number, toX: number, toY: number, color: string, label: string) => {
    const headlen = 8;
    const dx = toX - fromX;
    const dy = toY - fromY;
    const angle = Math.atan2(dy, dx);
    ctx.beginPath();
    ctx.moveTo(fromX, fromY);
    ctx.lineTo(toX, toY);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();
    
    ctx.beginPath();
    ctx.moveTo(toX, toY);
    ctx.lineTo(toX - headlen * Math.cos(angle - Math.PI / 6), toY - headlen * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(toX - headlen * Math.cos(angle + Math.PI / 6), toY - headlen * Math.sin(angle + Math.PI / 6));
    ctx.fillStyle = color;
    ctx.fill();
    
    // Label
    // ctx.fillStyle = color;
    // ctx.fillText(label, toX + 5, toY + 5); 
  };

  const handleReset = () => {
    stateRef.current = { theta: Math.PI / 4, omega: 0, history: [] };
    setIsPlaying(true);
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-black rounded-lg select-none">
      <div className="relative flex-grow border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-zinc-950 overflow-hidden">
        <canvas 
          ref={canvasRef}
          width={canvasDims.width} 
          height={canvasDims.height} 
          className={`w-full h-full block cursor-${isDragging ? 'grabbing' : 'grab'}`}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseLeave}
        />
        
        {/* Simple Legend */}
        {showVectors && (
            <div className="absolute top-2 left-2 pointer-events-none text-[10px] text-gray-500 bg-white/50 dark:bg-black/50 p-1 rounded">
                <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-red-500"></div>Gravity</div>
                <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-green-500"></div>Velocity</div>
                <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-amber-500"></div>Tension</div>
            </div>
        )}
      </div>
      
      {/* Controls */}
      <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-center bg-white dark:bg-black border-t dark:border-gray-800">
         <div className="flex gap-2">
            <button
                onClick={() => setIsPlaying(!isPlaying)}
                className={`flex-1 px-4 py-2 rounded font-medium transition-colors ${isPlaying ? 'bg-amber-100 text-amber-900 hover:bg-amber-200' : 'bg-green-100 text-green-900 hover:bg-green-200'}`}
            >
            {isPlaying ? 'Pause' : 'Play'}
            </button>
            <button
                onClick={handleReset}
                className="px-4 py-2 bg-gray-100 text-gray-800 dark:bg-zinc-800 dark:text-gray-200 rounded hover:bg-gray-200 dark:hover:bg-zinc-700 font-medium"
            >
            Reset
            </button>
         </div>
         
         <div className="flex flex-col">
            <label className="text-xs font-semibold text-gray-500 mb-2 flex justify-between">
                <span>String Length</span>
                <span>{params.length} px</span>
            </label>
            <input 
              type="range" 
              min="50" 
              max="350" 
              value={params.length} 
              onChange={(e) => setParams(p => ({ ...p, length: Number(e.target.value) }))}
              className="accent-blue-600 h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
            />
         </div>
         <div className="flex flex-col">
            <label className="text-xs font-semibold text-gray-500 mb-2 flex justify-between">
                 <span>Gravity</span>
                 <span>{params.gravity}</span>
            </label>
            <input 
              type="range" 
              min="0.1" 
              max="2.0" 
              step="0.1" 
              value={params.gravity} 
              onChange={(e) => setParams(p => ({ ...p, gravity: Number(e.target.value) }))}
              className="accent-blue-600 h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
            />
         </div>

         <div className="flex flex-col gap-2 text-xs">
             <label className="flex items-center gap-2 cursor-pointer opacity-80 hover:opacity-100">
                <input 
                    type="checkbox" 
                    checked={showVectors} 
                    onChange={(e) => setShowVectors(e.target.checked)} 
                    className="accent-blue-600"
                />
                Show Vectors
             </label>
             <label className="flex items-center gap-2 cursor-pointer opacity-80 hover:opacity-100">
                <input 
                    type="checkbox" 
                    checked={showEnergy} 
                    onChange={(e) => setShowEnergy(e.target.checked)} 
                    className="accent-blue-600"
                />
                Show Energy Graph
             </label>
         </div>
      </div>
    </div>
  );
}
