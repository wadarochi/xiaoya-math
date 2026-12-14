import { Eraser, PenTool, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface ScratchpadCanvasProps {
  resetSignal?: string;
}

export function ScratchpadCanvas({ resetSignal }: ScratchpadCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const [tool, setTool] = useState<'pen' | 'eraser'>('pen');
  const [penColor, setPenColor] = useState<'#1B7F6E' | '#D97706' | '#2563EB'>('#1B7F6E');

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  useEffect(() => {
    if (resetSignal) {
      clearCanvas();
    }
  }, [resetSignal]);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    lastPointRef.current = getPoint(e);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !lastPointRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const next = getPoint(e);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = 18;
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = penColor;
      ctx.lineWidth = 3;
    }
    ctx.beginPath();
    ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
    ctx.lineTo(next.x, next.y);
    ctx.stroke();
    ctx.restore();
    lastPointRef.current = next;
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
    lastPointRef.current = null;
  };

  return (
    <div className="rounded-xl border border-[var(--tw-border)] bg-[var(--tw-surface)] overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-[var(--tw-border-subtle)] bg-[var(--tw-elevated)]/70">
        <span className="text-xs font-semibold text-[var(--tw-text-secondary)]">演算草稿纸</span>
        <div className="flex items-center gap-1.5">
          {(['#1B7F6E', '#2563EB', '#D97706'] as const).map((c) => (
            <button
              key={c}
              type="button"
              aria-label="切换画笔颜色"
              onClick={() => {
                setTool('pen');
                setPenColor(c);
              }}
              className={`h-5 w-5 rounded-full border-2 cursor-pointer transition-transform ${
                tool === 'pen' && penColor === c ? 'scale-110 border-[var(--tw-text)]' : 'border-transparent'
              }`}
              style={{ backgroundColor: c }}
            />
          ))}
          <button
            type="button"
            onClick={() => setTool('pen')}
            className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium cursor-pointer ${
              tool === 'pen'
                ? 'bg-[var(--tw-accent-soft)] text-[var(--tw-accent-text)]'
                : 'text-[var(--tw-text-muted)] hover:bg-[var(--tw-hover)]'
            }`}
          >
            <PenTool className="h-3.5 w-3.5" />
            <span>画笔</span>
          </button>
          <button
            type="button"
            onClick={() => setTool('eraser')}
            className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium cursor-pointer ${
              tool === 'eraser'
                ? 'bg-[var(--tw-accent-soft)] text-[var(--tw-accent-text)]'
                : 'text-[var(--tw-text-muted)] hover:bg-[var(--tw-hover)]'
            }`}
          >
            <Eraser className="h-3.5 w-3.5" />
            <span>橡皮</span>
          </button>
          <button
            type="button"
            onClick={clearCanvas}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[var(--tw-text-muted)] hover:bg-[var(--tw-hover)] hover:text-[var(--tw-danger)] cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>清空</span>
          </button>
        </div>
      </div>

      <div
        className="relative h-48 w-full touch-none"
        style={{
          backgroundImage:
            'radial-gradient(var(--tw-border) 1px, transparent 1px)',
          backgroundSize: '18px 18px',
        }}
      >
        <canvas
          ref={canvasRef}
          width={900}
          height={260}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="h-full w-full cursor-crosshair"
        />
      </div>
    </div>
  );
}
