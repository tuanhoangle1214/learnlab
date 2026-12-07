'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Badge } from '@/components/ui/Badge';
import { Play, Pause, RotateCcw, HelpCircle } from 'lucide-react';

interface SequencePoint {
  n: number;
  value: number;
  withinEpsilon: boolean;
}

interface SimulationState {
  epsilon: number;
  N: number;
  L: number;
  sequence: SequencePoint[];
  isPlaying: boolean;
  currentN: number;
  maxN: number;
  animationSpeed: number;
}

const DEFAULT_CONFIG = {
  L: 0,
  epsilon: 0.5,
  maxN: 50,
  animationSpeed: 1,
};

function generateSequence(L: number, maxN: number): SequencePoint[] {
  const points: SequencePoint[] = [];
  for (let n = 1; n <= maxN; n++) {
    // Sequence: a_n = 1/n + sin(n)/n^2 (converges to 0)
    // Using 1/n for simpler visualization
    const value = 1 / n + Math.sin(n) * 0.1 / n;
    points.push({
      n,
      value,
      withinEpsilon: false, // Will be calculated
    });
  }
  return points;
}

export function EpsilonNSimulation({
  width = 800,
  height = 400,
}: { width?: number; height?: number }) {
  const [state, setState] = useState<SimulationState>({
    epsilon: DEFAULT_CONFIG.epsilon,
    N: Math.ceil(1 / DEFAULT_CONFIG.epsilon),
    L: DEFAULT_CONFIG.L,
    sequence: [],
    isPlaying: false,
    currentN: 0,
    maxN: DEFAULT_CONFIG.maxN,
    animationSpeed: 1,
  });

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);

  // Initialize sequence
  useEffect(() => {
    const seq = generateSequence(state.L, state.maxN);
    setState(prev => ({ ...prev, sequence: seq }));
  }, [state.L, state.maxN]);

  // Update withinEpsilon when epsilon or N changes
  useEffect(() => {
    setState(prev => ({
      ...prev,
      sequence: prev.sequence.map(p => ({
        ...p,
        withinEpsilon: Math.abs(p.value - prev.L) < prev.epsilon,
      })),
      N: Math.ceil(1 / prev.epsilon),
    }));
  }, [state.epsilon, state.L]);

  // Animation loop
  const animate = useCallback((timestamp: number) => {
    if (!state.isPlaying) return;

    const deltaTime = timestamp - lastTimeRef.current;
    lastTimeRef.current = timestamp;

    // Update currentN based on animation speed
    const step = (state.animationSpeed * deltaTime) / 1000; // n per second
    setState(prev => {
      const newCurrentN = Math.min(prev.currentN + step, prev.maxN);
      if (newCurrentN >= prev.maxN) {
        return { ...prev, currentN: newCurrentN, isPlaying: false };
      }
      return { ...prev, currentN: newCurrentN };
    });

    animationRef.current = requestAnimationFrame(animate);
  }, [state.isPlaying, state.animationSpeed, state.maxN]);

  useEffect(() => {
    if (state.isPlaying) {
      lastTimeRef.current = performance.now();
      animationRef.current = requestAnimationFrame(animate);
    } else if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [state.isPlaying, animate]);

  // Draw on canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.scale(dpr, dpr);

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      const padding = 60;
      const plotWidth = width - 2 * padding;
      const plotHeight = height - 2 * padding;

      // Y-axis scale: from -maxEpsilon to +maxEpsilon
      const maxEpsilon = Math.max(1, state.epsilon * 3);
      const yScale = plotHeight / (2 * maxEpsilon);
      const xScale = plotWidth / state.maxN;

      const centerY = padding + plotHeight / 2; // L = 0 at center

      // Draw grid
      ctx.strokeStyle = '#374151'; // gray-700
      ctx.lineWidth = 0.5;

      // Horizontal grid lines
      for (let i = -3; i <= 3; i++) {
        const y = centerY - i * maxEpsilon / 3 * yScale;
        ctx.beginPath();
        ctx.moveTo(padding, y);
        ctx.lineTo(width - padding, y);
        ctx.stroke();
      }

      // Vertical grid lines
      for (let n = 0; n <= state.maxN; n += 5) {
        const x = padding + n * xScale;
        ctx.beginPath();
        ctx.moveTo(x, padding);
        ctx.lineTo(x, height - padding);
        ctx.stroke();
      }

      // Draw L line (limit)
      ctx.strokeStyle = '#10b981'; // emerald-500
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(padding, centerY);
      ctx.lineTo(width - padding, centerY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw epsilon band
      const epsilonTop = centerY - state.epsilon * yScale;
      const epsilonBottom = centerY + state.epsilon * yScale;

      ctx.fillStyle = 'rgba(59, 130, 246, 0.15)'; // blue-500 with opacity
      ctx.fillRect(padding, epsilonTop, plotWidth, epsilonBottom - epsilonTop);

      // Epsilon boundary lines
      ctx.strokeStyle = '#3b82f6'; // blue-500
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 4]);
      ctx.beginPath();
      ctx.moveTo(padding, epsilonTop);
      ctx.lineTo(width - padding, epsilonTop);
      ctx.moveTo(padding, epsilonBottom);
      ctx.lineTo(width - padding, epsilonBottom);
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw N marker line
      const N = Math.min(state.N, state.maxN);
      const Nx = padding + N * xScale;
      ctx.strokeStyle = '#f59e0b'; // amber-500
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(Nx, padding);
      ctx.lineTo(Nx, height - padding);
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw sequence points
      state.sequence.forEach((point, index) => {
        const n = index + 1;
        if (n > state.currentN && state.isPlaying) return; // Don't draw future points during animation
        if (n > state.currentN && !state.isPlaying) return; // Don't draw future points when paused

        const x = padding + n * xScale;
        const y = centerY - point.value * yScale;

        // Point color based on whether within epsilon
        const withinEps = Math.abs(point.value - state.L) < state.epsilon;
        ctx.fillStyle = withinEps ? '#10b981' : '#ef4444';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;

        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Draw connecting line
        if (index > 0) {
          const prevPoint = state.sequence[index - 1];
          const prevX = padding + index * xScale;
          const prevY = centerY - prevPoint.value * yScale;
          ctx.strokeStyle = '#6b7280'; // gray-500
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(prevX, prevY);
          ctx.lineTo(x, y);
          ctx.stroke();
        }
      });

      // Highlight current N point if playing
      if (state.isPlaying && state.currentN > 0) {
        const n = Math.floor(state.currentN);
        if (n > 0 && n <= state.sequence.length) {
          const point = state.sequence[n - 1];
          const x = padding + n * xScale;
          const y = centerY - point.value * yScale;
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(x, y, 8, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Labels
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillStyle = '#9ca3af'; // gray-400
      ctx.textAlign = 'center';

      // L label
      ctx.fillText('L = 0', padding - 20, centerY + 4);

      // Epsilon labels
      ctx.fillStyle = '#3b82f6';
      ctx.fillText(`+ε (${state.epsilon.toFixed(2)})`, width - padding + 30, epsilonTop + 4);
      ctx.fillText(`-ε (${-state.epsilon.toFixed(2)})`, width - padding + 30, epsilonBottom + 4);

      // N label
      ctx.fillStyle = '#f59e0b';
      ctx.fillText(`N = ${N}`, Nx, padding - 10);

      // X-axis label
      ctx.fillStyle = '#9ca3af';
      ctx.fillText('n (chỉ số)', width - padding + 30, height - padding + 25);

      // Y-axis label
      ctx.save();
      ctx.translate(20, height / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText('aₙ', 0, 0);
      ctx.restore();
    };

    draw();
  }, [state, width, height]);

  const handleEpsilonChange = (value: number) => {
    setState(prev => ({ ...prev, epsilon: value }));
  };

  const handleSpeedChange = (value: number) => {
    setState(prev => ({ ...prev, animationSpeed: value }));
  };

  const handlePlayPause = () => {
    setState(prev => ({ ...prev, isPlaying: !prev.isPlaying }));
  };

  const handleReset = () => {
    setState(prev => ({ ...prev, currentN: 0, isPlaying: false }));
  };

  const handleRestart = () => {
    setState(prev => ({
      ...prev,
      currentN: 0,
      isPlaying: false,
      sequence: generateSequence(prev.L, prev.maxN),
    }));
  };

  // Calculate status
  const N = Math.min(state.N, state.maxN);
  const allWithinEpsilon = state.sequence.slice(N - 1).every(p => Math.abs(p.value - state.L) < state.epsilon);
  const currentPoint = state.sequence[Math.floor(state.currentN)] || state.sequence[0];

  return (
    <div className="w-full h-full flex flex-col bg-gray-900 rounded-xl overflow-hidden">
      {/* Canvas Area */}
      <div className="flex-1 relative">
        <canvas
          ref={canvasRef}
          className="w-full h-full"
          aria-label="Mô phỏng định nghĩa ε-N"
        />

        {/* Legend Overlay */}
        <div className="absolute top-4 left-4 right-4 flex flex-wrap gap-2 justify-center">
          <Badge variant="outline" className="bg-emerald-500/20 text-emerald-400 border-emerald-500/50">
            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block mr-1" /> L = 0 (Giới hạn)
          </Badge>
          <Badge variant="outline" className="bg-blue-500/20 text-blue-400 border-blue-500/50">
            <span className="w-2 h-2 rounded-full bg-blue-500 inline-block mr-1" /> Dải ±ε
          </Badge>
          <Badge variant="outline" className="bg-amber-500/20 text-amber-400 border-amber-500/50">
            <span className="w-2 h-2 rounded-full bg-amber-500 inline-block mr-1" /> N = {N}
          </Badge>
          <Badge variant="outline" className={cn(
            'bg-gray-500/20 text-gray-400 border-gray-500/50',
            state.isPlaying && 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50'
          )}>
            {state.isPlaying ? (
              <> <Play className="w-3 h-3 inline mr-1" /> Đang chạy... </>
            ) : (
              <> <Pause className="w-3 h-3 inline mr-1" /> Đã dừng </>
            )}
          </Badge>
        </div>

        {/* Info Panel Bottom */}
        <div className="absolute bottom-4 left-4 right-4 flex flex-wrap gap-3 justify-center">
          <div className="bg-gray-900/80 backdrop-blur rounded-lg p-3 px-4 text-sm text-white">
            <span className="text-gray-400">aₙ = 1/n + 0.1·sin(n)/n</span>
          </div>
          <div className="bg-gray-900/80 backdrop-blur rounded-lg p-3 px-4 text-sm text-white">
            ε = {state.epsilon.toFixed(3)} → N = {N}
          </div>
        </div>
      </div>

      {/* Controls Panel */}
      <div className="p-4 border-t border-gray-700 bg-gray-950 space-y-4">
        {/* Epsilon Slider */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <Label className="text-white font-medium">ε (epsilon) — Độ chính xác mong muốn</Label>
            <span className="text-blue-400 font-mono text-lg">{state.epsilon.toFixed(3)}</span>
          </div>
          <input
            type="range"
            value={state.epsilon}
            onChange={(e) => handleEpsilonChange(parseFloat(e.target.value))}
            min={0.05}
            max={1.5}
            step={0.01}
            className="w-full h-2 bg-gray-700 rounded-lg appearance-none accent-blue-500 cursor-pointer"
          />
          <p className="text-xs text-gray-500 mt-1 text-center">
            ε nhỏ hơn → N lớn hơn (cần đợi lâu hơn để hội tụ)
          </p>
        </div>

        {/* Animation Speed */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <Label className="text-white font-medium">Tốc độ hoạt ảnh</Label>
            <span className="text-amber-400 font-mono">{state.animationSpeed.toFixed(1)}x</span>
          </div>
          <input
            type="range"
            value={state.animationSpeed}
            onChange={(e) => handleSpeedChange(parseFloat(e.target.value))}
            min={0.5}
            max={5}
            step={0.1}
            className="w-full h-2 bg-gray-700 rounded-lg appearance-none accent-amber-500 cursor-pointer"
          />
        </div>

        {/* Playback Controls */}
        <div className="flex items-center justify-center gap-3 pt-2">
          <Button
            variant="outline"
            size="lg"
            onClick={handleRestart}
            className="gap-2"
          >
            <RotateCcw className="w-5 h-5" />
            Khởi động lại
          </Button>
          <Button
            variant="primary"
            size="lg"
            onClick={handlePlayPause}
            className="gap-2 min-w-[140px] justify-center"
          >
            {state.isPlaying ? (
              <> <Pause className="w-5 h-5" /> Tạm dừng </>
            ) : (
              <> <Play className="w-5 h-5" /> Phát </>
            )}
          </Button>
          <Button
            variant="outline"
            size="lg"
            onClick={handleReset}
            className="gap-2"
          >
            <RotateCcw className="w-5 h-5" />
            Reset vị trí
          </Button>
        </div>

        {/* Explanation */}
        <div className="bg-gray-800/50 rounded-lg p-3 border border-gray-700">
          <div className="flex items-start gap-2">
            <HelpCircle className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-gray-300 space-y-1">
              <p className="font-medium text-white">Định nghĩa ε-N:</p>
              <p>{'∀ε > 0, ∃N ∈ ℕ: ∀n > N ⇒ |aₙ - L| < ε'}</p>
              <p className="text-xs text-gray-400">
                Kéo thanh trượt ε để thay đổi độ chính xác. N sẽ tự động tính toán.
                Các điểm {' '}<span className="text-emerald-400">xanh</span>{' '}nằm trong dải ε,
                các điểm {' '}<span className="text-red-400">đỏ</span>{' '}nằm ngoài.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Simple Slider component for this file (using existing UI Slider would need import)
function Slider({ value, onValueChange, min, max, step, className }: {
  value: number[];
  onValueChange: (v: number[]) => void;
  min: number;
  max: number;
  step: number;
  className?: string;
}) {
  return (
    <input
      type="range"
      value={value[0]}
      onChange={(e) => onValueChange([parseFloat(e.target.value)])}
      min={min}
      max={max}
      step={step}
      className={cn('w-full h-2 bg-gray-700 rounded-lg appearance-none accent-blue-500 cursor-pointer', className)}
    />
  );
}