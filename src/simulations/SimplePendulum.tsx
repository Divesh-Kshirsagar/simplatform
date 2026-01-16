"use client";

import React, { useEffect, useRef, useState } from 'react';

export default function SimplePendulum() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // State
  const [isPlaying, setIsPlaying] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [showVectors, setShowVectors] = useState(false);
  const [showEnergy, setShowEnergy] = useState(true);
  const [slowMotion, setSlowMotion] = useState(false);
  const [activeTab, setActiveTab] = useState<'controls' | 'experiments'>('experiments');
  
  // Physics Parameters
  // Visual scale: 1cm = 2px approximately for screen fit
  // We'll expose "cm" to user, but use pixels internally
  const [params, setParams] = useState({
    lengthCm: 200, 
    gravity: 9.8, // m/s^2 real world reference
    mass: 5, // kg
    damping: 0.999, 
  });

  // Simulation State
  const stateRef = useRef({
    theta: Math.PI / 6, // 30 degrees initial
    omega: 0,
    history: [] as {x: number, y: number}[] 
  });

  const canvasDims = { width: 800, height: 500 };

  // Helper map cm to pixels
  const lenPx = params.lengthCm * 1.5; // Scale factor

  // Theoretical Period
  // T = 2 * PI * sqrt(L/g)
  // L in meters = lengthCm / 100
  const period = (2 * Math.PI * Math.sqrt((params.lengthCm / 100) / params.gravity)).toFixed(2);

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
        const { damping } = params;
        
        // Physics Loop (Multi-step for stability if normal speed, or just one)
        // Adjust time step for slow motion
        const dt = slowMotion ? 0.05 : 0.2; 
        
        // alpha = -(g/L) * sin(theta)
        // We use the real g and L for the ratio to keep physics "feeling" right relative to displayed nums
        // alpha = -(9.8 / (lengthCm/100)) * sin(theta)
        // Need to tune this constant to make visual speed pleasing
        const g = params.gravity * 2; // visual scaling constant
        const L = params.lengthCm;
        const alpha = (-1 * g / L) * Math.sin(theta); 
        
        let newOmega = omega + alpha * dt;
        newOmega *= damping;
        const newTheta = theta + newOmega * dt;

        // Trace
        let newHistory = [...history];
        if (history.length > 50) newHistory.shift();
        const pos = getBobPos(newTheta, lenPx);
        newHistory.push({ x: pos.x, y: pos.y });

        stateRef.current = {
          theta: newTheta,
          omega: newOmega,
          history: newHistory
        };
      }

      // Draw always uses current state
      draw(ctx, canvasDims.width, canvasDims.height, stateRef.current.theta, stateRef.current.omega, params, lenPx);
      requestID = requestAnimationFrame(loop);
    };

    loop();
    return () => cancelAnimationFrame(requestID);
  }, [isPlaying, isDragging, params, showVectors, showEnergy, slowMotion, lenPx]);

  // Interaction (same as before)
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const { theta } = stateRef.current;
    const pos = getBobPos(theta, lenPx);

    const dist = Math.sqrt(Math.pow(mouseX - pos.x, 2) + Math.pow(mouseY - pos.y, 2));
    if (dist < 40) { // Larger hit area
      setIsDragging(true);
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
    const dx = mouseX - originX;
    const dy = mouseY - originY;
    let angle = Math.atan2(dx, dy); 
    stateRef.current.theta = angle;
    stateRef.current.omega = 0; 
    stateRef.current.history = []; 
  };

  const handleMouseUp = () => setIsDragging(false);
  const handleMouseLeave = () => setIsDragging(false);


  // Drawing Logic
  const draw = (ctx: CanvasRenderingContext2D, width: number, height: number, theta: number, omega: number, p: typeof params, lengthPx: number) => {
    ctx.clearRect(0, 0, width, height);
    
    const { x: bobX, y: bobY, originX, originY } = getBobPos(theta, lengthPx);

    // 1. Draw Trace
    if (stateRef.current.history.length > 1) {
        ctx.beginPath();
        ctx.moveTo(stateRef.current.history[0].x, stateRef.current.history[0].y);
        for (let i = 1; i < stateRef.current.history.length; i++) {
            ctx.lineTo(stateRef.current.history[i].x, stateRef.current.history[i].y);
        }
        ctx.strokeStyle = 'rgba(59, 130, 246, 0.2)'; 
        ctx.lineWidth = 2;
        ctx.stroke();
    }

    // 2. Draw String
    ctx.beginPath();
    ctx.moveTo(originX, originY);
    ctx.lineTo(bobX, bobY);
    ctx.strokeStyle = window.matchMedia('(prefers-color-scheme: dark)').matches ? '#777' : '#333';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 3. Draw Vectors
    if (showVectors && !isDragging) {
        const vScale = 30; // Scale for visibility
        const vx = lengthPx * omega * Math.cos(theta) * 0.05; // scaling factor
        const vy = -lengthPx * omega * Math.sin(theta) * 0.05;
        drawArrow(ctx, bobX, bobY, bobX + vx * vScale, bobY + vy * vScale, '#10b981', 'v');
        drawArrow(ctx, bobX, bobY, bobX, bobY + p.gravity * 8, '#ef4444', 'g');
    }

    // 4. Draw Bob (Size depends on Mass)
    const bobRadius = 15 + p.mass; 
    ctx.beginPath();
    ctx.arc(bobX, bobY, bobRadius, 0, Math.PI * 2);
    ctx.fillStyle = isDragging ? '#60a5fa' : '#3b82f6';
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
    
    // Mass label on bob
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '10px sans-serif';
    ctx.fillText(`${p.mass}kg`, bobX, bobY);

    // 5. Angle Arc
    if (!isPlaying || isDragging) {
        ctx.beginPath();
        // Dashed vertical line
        ctx.setLineDash([5, 5]);
        ctx.moveTo(originX, originY);
        ctx.lineTo(originX, originY + lengthPx + 40);
        ctx.strokeStyle = 'rgba(150,150,150,0.5)';
        ctx.stroke();
        ctx.setLineDash([]);
        
        // Arc
        const degrees = (theta * 180 / Math.PI).toFixed(0);
        ctx.beginPath();
        ctx.arc(originX, originY, 40, Math.PI/2, Math.PI/2 + theta, theta < 0);
        ctx.strokeStyle = '#f59e0b';
        ctx.stroke();
        ctx.fillStyle = '#f59e0b';
        ctx.fillText(`${Math.abs(Number(degrees))}°`, originX + Math.sin(theta/2)*50, originY + Math.cos(theta/2)*50 + 10);
    }

    // 6. Draw Energy Bars (Overlay)
    if (showEnergy) {
       drawEnergyBars(ctx, width, height, theta, omega, p, lengthPx);
    }
  };

  const drawEnergyBars = (ctx: CanvasRenderingContext2D, width: number, height: number, theta: number, omega: number, p: typeof params, lengthPx: number) => {
    // PE prop to (1 - cos theta)
    // KE prop to omega^2
    const h = (1 - Math.cos(theta));
    const v2 = omega * omega; // raw v squared proportional
    
    // Scale for visualization
    const pe = h * 200; 
    // KE: v = L*omega. KE ~ v^2. 
    // Ideally total energy constant. PE_max = (1-cos(theta_max)).
    // At bottom, KE_max = PE_max.
    // So KE_scaled should match PE_scaled magnitude.
    // Approx relationship for visualization
    const ke = v2 * 2000; // tuned factor

    const totalE = pe + ke;
    const maxH = 100;
    const scale = totalE > 0 ? (maxH / Math.max(totalE, 250)) : 1;

    const startX = width - 120;
    const startY = 40;
    const w = 15;
    
    // Background
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(startX - 10, startY - 10, 100, 140);
    
    // Labels
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'left';
    ctx.fillText("Energy", startX, startY + 5);

    // Bars
    const drawBar = (x:number, val:number, color:string, label:string) => {
        const barH = Math.min(val * scale, 100);
        ctx.fillStyle = '#333';
        ctx.fillRect(x, startY + 20, w, 100); // track
        ctx.fillStyle = color;
        ctx.fillRect(x, startY + 20 + (100 - barH), w, barH);
        ctx.fillText(label, x, startY + 135);
    };

    drawBar(startX, pe, '#ef4444', 'PE');
    drawBar(startX + 30, ke, '#10b981', 'KE');
    drawBar(startX + 60, totalE, '#3b82f6', 'Tot');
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
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(toX, toY);
    ctx.lineTo(toX - headlen * Math.cos(angle - Math.PI / 6), toY - headlen * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(toX - headlen * Math.cos(angle + Math.PI / 6), toY - headlen * Math.sin(angle + Math.PI / 6));
    ctx.fillStyle = color;
    ctx.fill();
  };

  const handleReset = () => {
    stateRef.current = { theta: Math.PI / 6, omega: 0, history: [] };
    setIsPlaying(true);
    setSlowMotion(false);
  };

  return (
    <div className="flex flex-col lg:flex-row h-[600px] bg-white dark:bg-black rounded-lg overflow-hidden border border-gray-200 dark:border-gray-800">
      
      {/* LEFT: Simulation Canvas */}
      <div className="flex-grow relative bg-gray-50 dark:bg-zinc-950">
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
        
        {/* Readings Overlay */}
        <div className="absolute top-4 left-4 font-mono text-sm bg-white/90 dark:bg-black/80 p-3 rounded shadow pointer-events-none">
            <div className="mb-1">Time: {period}s <span className="text-gray-500">(Period T)</span></div>
            <div className="mb-1">Length: {params.lengthCm}cm</div>
            <div className="mb-1">Mass: {params.mass}kg</div>
            <div className={`mt-2 font-bold ${slowMotion ? 'text-amber-500' : 'text-gray-400'}`}>
                {slowMotion ? '⚠ SLOW MOTION' : ''}
            </div>
        </div>
      </div>

      {/* RIGHT: Interactive Panel */}
      <div className="w-full lg:w-96 flex flex-col border-l border-gray-200 dark:border-gray-800 bg-white dark:bg-zinc-900">
        
        {/* Tabs */}
        <div className="flex border-b border-gray-200 dark:border-gray-800">
            <button 
                onClick={() => setActiveTab('experiments')}
                className={`flex-1 py-3 font-medium text-sm ${activeTab === 'experiments' ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50 dark:bg-blue-900/20' : 'text-gray-500 hover:text-gray-700'}`}
            >
                🔬 Lesson Plan
            </button>
            <button 
                onClick={() => setActiveTab('controls')}
                className={`flex-1 py-3 font-medium text-sm ${activeTab === 'controls' ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50 dark:bg-blue-900/20' : 'text-gray-500 hover:text-gray-700'}`}
            >
                🎛️ Sandbox Controls
            </button>
        </div>

        {/* Tab Content */}
        <div className="flex-grow overflow-y-auto p-6">
            
            {activeTab === 'experiments' && (
                <div className="space-y-8">
                    
                    {/* Experiment 1 */}
                    <div className="space-y-3">
                        <h3 className="font-bold text-lg text-blue-600">Experiment 1: The Mass Illusion</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                            Does a heavier pendulum swing faster? Let's find out.
                        </p>
                        <div className="bg-gray-100 dark:bg-zinc-800 p-4 rounded text-sm space-y-2">
                             <p>1. Set <strong>Length</strong> to 200cm.</p>
                             <p>2. Set <strong>Mass</strong> to 5kg.</p>
                             <p>3. Drag to 30° and release. Note the Period T.</p>
                             <p>4. Change <strong>Mass</strong> to 20kg.</p>
                        </div>
                        <div className="p-3 border border-blue-200 bg-blue-50 dark:bg-blue-900/20 rounded">
                            <label className="text-xs font-bold text-blue-800 dark:text-blue-300 block mb-1">QUICK SETTINGS</label>
                            <label className="text-xs flex justify-between mb-1"><span>Mass</span> <span>{params.mass}kg</span></label>
                            <input 
                                type="range" min="1" max="20" value={params.mass} 
                                onChange={(e) => setParams(p => ({...p, mass: Number(e.target.value)}))}
                                className="w-full accent-blue-600"
                            />
                        </div>
                    </div>

                    {/* Experiment 2 */}
                    <div className="space-y-3">
                        <h3 className="font-bold text-lg text-purple-600">Experiment 2: The Length Law</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                            How does length affect time?
                        </p>
                         <div className="bg-gray-100 dark:bg-zinc-800 p-4 rounded text-sm space-y-2">
                             <p>1. Set <strong>Length</strong> to 100cm. Record T.</p>
                             <p>2. Set <strong>Length</strong> to 300cm.</p>
                             <p><strong>Question:</strong> Did the period triple? Or double?</p>
                        </div>
                        <div className="p-3 border border-purple-200 bg-purple-50 dark:bg-purple-900/20 rounded">
                             <label className="text-xs font-bold text-purple-800 dark:text-purple-300 block mb-1">QUICK SETTINGS</label>
                            <label className="text-xs flex justify-between mb-1"><span>Length</span> <span>{params.lengthCm}cm</span></label>
                            <input 
                                type="range" min="50" max="300" step="10" value={params.lengthCm} 
                                onChange={(e) => setParams(p => ({...p, lengthCm: Number(e.target.value)}))}
                                className="w-full accent-purple-600"
                            />
                        </div>
                    </div>

                    {/* Experiment 3 */}
                    <div className="space-y-3">
                        <h3 className="font-bold text-lg text-green-600">Experiment 3: Energy Swap</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                           Watch the Kinetic (Green) vs Potential (Red) energy trade-off.
                        </p>
                        <div className="bg-gray-100 dark:bg-zinc-800 p-4 rounded text-sm space-y-2">
                             <p>1. Turn on <strong className="text-amber-500">Slow Motion</strong>.</p>
                             <p>2. Watch the Energy bars.</p>
                             <p><strong>Question:</strong> Where is the bob when Green bar (KE) is max?</p>
                        </div>
                        <div className="flex items-center gap-2">
                             <button
                                onClick={() => setSlowMotion(!slowMotion)}
                                className={`px-3 py-1 rounded text-sm font-bold border ${slowMotion ? 'bg-amber-100 border-amber-500 text-amber-700' : 'bg-white border-gray-300 text-gray-700'}`}
                             >
                                {slowMotion ? '🐢 Slow Mo ON' : '🐢 Slow Mo OFF'}
                             </button>
                             <label className="flex items-center gap-2 text-xs cursor-pointer select-none">
                                <input 
                                    type="checkbox" 
                                    checked={showEnergy} 
                                    onChange={(e) => setShowEnergy(e.target.checked)} 
                                />
                                Show Bars
                             </label>
                        </div>
                    </div>

                </div>
            )}

            {activeTab === 'controls' && (
                <div className="space-y-6">
                    <div>
                        <label className="text-xs font-bold text-gray-500 block mb-2">PLAYBACK</label>
                        <div className="flex gap-2">
                             <button onClick={() => setIsPlaying(!isPlaying)} className="flex-1 px-4 py-2 bg-blue-100 text-blue-900 rounded hover:bg-blue-200">
                                {isPlaying ? 'Pause' : 'Resume'}
                             </button>
                             <button onClick={handleReset} className="px-4 py-2 bg-gray-100 text-gray-900 rounded hover:bg-gray-200">
                                Reset
                             </button>
                        </div>
                    </div>
                    
                    <hr className="border-gray-200 dark:border-gray-800" />

                    <div>
                        <label className="text-xs font-bold text-gray-500 block mb-2">PARAMETERS</label>
                        <div className="space-y-4">
                            <div>
                                <label className="text-xs flex justify-between mb-1"><span>Length</span> <span>{params.lengthCm} cm</span></label>
                                <input type="range" min="50" max="300" step="10" value={params.lengthCm} onChange={(e) => setParams(p => ({...p, lengthCm: Number(e.target.value)}))} className="w-full" />
                            </div>
                            <div>
                                <label className="text-xs flex justify-between mb-1"><span>Mass</span> <span>{params.mass} kg</span></label>
                                <input type="range" min="1" max="20" value={params.mass} onChange={(e) => setParams(p => ({...p, mass: Number(e.target.value)}))} className="w-full" />
                            </div>
                            <div>
                                <label className="text-xs flex justify-between mb-1"><span>Gravity</span> <span>{params.gravity} m/s²</span></label>
                                <input type="range" min="1" max="20" step="0.1" value={params.gravity} onChange={(e) => setParams(p => ({...p, gravity: Number(e.target.value)}))} className="w-full" />
                            </div>
                        </div>
                    </div>
                    
                    <hr className="border-gray-200 dark:border-gray-800" />

                     <div>
                        <label className="text-xs font-bold text-gray-500 block mb-2">VIEW START</label>
                        <div className="space-y-2">
                            <label className="flex items-center gap-2 text-sm">
                                <input type="checkbox" checked={showVectors} onChange={(e) => setShowVectors(e.target.checked)} />
                                Show Vectors
                            </label>
                            <label className="flex items-center gap-2 text-sm">
                                <input type="checkbox" checked={showEnergy} onChange={(e) => setShowEnergy(e.target.checked)} />
                                Show Energy Graph
                            </label>
                            <label className="flex items-center gap-2 text-sm">
                                <input type="checkbox" checked={slowMotion} onChange={(e) => setSlowMotion(e.target.checked)} />
                                Slow Motion
                            </label>
                        </div>
                    </div>
                </div>
            )}
        </div>

      </div>
    </div>
  );
}
