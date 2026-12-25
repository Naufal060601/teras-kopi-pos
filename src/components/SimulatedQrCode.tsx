import { useMemo } from 'react';

interface SimulatedQrCodeProps {
  payload: string;
  size?: number;
}

/**
 * Render pola QR simulasi deterministik (SVG offline) dari payload QrisPayment.
 * Memiliki 3 finder pattern klasik agar tampak jelas pada layar kasir.
 */
export function SimulatedQrCode({ payload, size = 180 }: SimulatedQrCodeProps) {
  const gridSize = 21;

  const matrix = useMemo(() => {
    const grid: boolean[][] = Array.from({ length: gridSize }, () =>
      Array.from({ length: gridSize }, () => false),
    );

    const drawFinder = (startRow: number, startCol: number) => {
      for (let r = 0; r < 7; r += 1) {
        for (let c = 0; c < 7; c += 1) {
          const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
          const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          grid[startRow + r][startCol + c] = isBorder || isCenter;
        }
      }
    };

    const isReserved = (r: number, c: number) => {
      const topLeft = r < 8 && c < 8;
      const topRight = r < 8 && c >= gridSize - 8;
      const bottomLeft = r >= gridSize - 8 && c < 8;
      return topLeft || topRight || bottomLeft;
    };

    drawFinder(0, 0);
    drawFinder(0, gridSize - 7);
    drawFinder(gridSize - 7, 0);

    // Timing patterns
    for (let i = 8; i < gridSize - 8; i += 1) {
      grid[6][i] = i % 2 === 0;
      grid[i][6] = i % 2 === 0;
    }

    // Hash sederhana dari payload untuk mengisi modul data
    let hash = 2166136261;
    for (let i = 0; i < payload.length; i += 1) {
      hash ^= payload.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    for (let r = 0; r < gridSize; r += 1) {
      for (let c = 0; c < gridSize; c += 1) {
        if (isReserved(r, c) || r === 6 || c === 6) continue;
        hash ^= (r * 31 + c * 17) ^ payload.charCodeAt((r + c) % payload.length);
        hash = Math.imul(hash, 16777619);
        grid[r][c] = (hash & 1) === 1;
      }
    }

    return grid;
  }, [payload]);

  const cell = size / gridSize;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label="Kode QRIS Simulasi"
      className="rounded-lg bg-white"
    >
      <rect width={size} height={size} fill="#FFFFFF" />
      {matrix.map((row, r) =>
        row.map((filled, c) =>
          filled ? (
            <rect
              key={`${r}-${c}`}
              x={c * cell}
              y={r * cell}
              width={cell + 0.25}
              height={cell + 0.25}
              fill="#10241A"
            />
          ) : null,
        ),
      )}
    </svg>
  );
}
