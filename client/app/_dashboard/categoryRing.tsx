'use client';

import type { GastoCategoria } from '@/components/props';
import type { ChartConfig } from '@/components/ui/chart';
import { ChartContainer } from '@/components/ui/chart';
import { formatearMonto } from '@/lib/formatos';
import {
  Label,
  PolarAngleAxis,
  PolarRadiusAxis,
  RadialBar,
  RadialBarChart,
} from 'recharts';

// Un solo dato por anillo; el color va en el propio dato (fill)
const config: ChartConfig = { value: { label: 'Gastado' } };

// Anillo de una categoria con limite: porcentaje en el centro y, a la derecha,
// nombre, gastado / limite y lo que queda (o lo que se pasa).
// Los importes y el porcentaje vienen del back; aqui solo se muestran.
export default function CategoryRing({
  category,
}: {
  category: GastoCategoria;
}) {
  // Sin limite el back manda estos campos a null: no hay anillo que pintar
  if (
    category.limite === null ||
    category.porcentaje === null ||
    category.restante === null ||
    category.exceso === null
  ) {
    return null;
  }

  // Rojo segun el exceso (el porcentaje va redondeado y puede engañar)
  const isOver = Number(category.exceso) > 0;
  // El anillo se llena como maximo al 100 %; el centro muestra el porcentaje real
  const ringValue = Math.min(Number(category.porcentaje), 100);
  const data = [
    {
      value: ringValue,
      fill: isOver ? 'var(--destructive)' : 'var(--primary)',
    },
  ];

  return (
    // Movil: anillo arriba y texto centrado debajo (la celda mide ~160 px);
    // desde sm: anillo a la izquierda y texto a la derecha
    <div className="flex min-w-0 flex-col items-center gap-2 text-center sm:flex-row sm:gap-3 sm:text-left">
      <ChartContainer
        config={config}
        className="aspect-square size-28 shrink-0"
        // Igual que size-28 (112 px): evita que el primer frame se pinte en 320x200 y salte
        initialDimension={{ width: 112, height: 112 }}
      >
        {/* 90 a -270: vuelta completa en sentido horario empezando por arriba */}
        <RadialBarChart
          data={data}
          startAngle={90}
          endAngle={-270}
          innerRadius={42}
          outerRadius={56}
        >
          {/* Sin este dominio, la escala sale de los datos y el anillo siempre se ve lleno */}
          <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
          {/* Recharts anima 1500 ms por defecto: se acorta para que el % del centro y el anillo vayan a la par */}
          <RadialBar
            dataKey="value"
            background
            cornerRadius={10}
            animationDuration={300}
            animationEasing="ease-out"
          />
          <PolarRadiusAxis tick={false} tickLine={false} axisLine={false}>
            <Label
              content={({ viewBox }) => {
                if (viewBox && 'cx' in viewBox && 'cy' in viewBox) {
                  return (
                    <text
                      x={viewBox.cx}
                      y={viewBox.cy}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      className={
                        isOver
                          ? 'fill-destructive text-base font-semibold'
                          : 'fill-foreground text-base font-semibold'
                      }
                    >
                      {category.porcentaje} %
                    </text>
                  );
                }
                return null;
              }}
            />
          </PolarRadiusAxis>
        </RadialBarChart>
      </ChartContainer>

      {/* w-full en movil: sin ancho definido, truncate no llega a cortar el nombre */}
      <div className="w-full min-w-0 sm:w-auto">
        <p className="text-base font-semibold truncate sm:text-lg">
          {category.nombre}
        </p>
        {/* Montos separados del nombre */}
        <div className="mt-1 sm:mt-2">
          {/* En movil se oculta: el % del anillo y la linea de abajo ya lo dicen */}
          <p className="hidden text-muted-foreground tabular-nums truncate sm:block sm:text-sm">
            {formatearMonto(category.importe)} /{' '}
            {formatearMonto(category.limite)}
          </p>
          {isOver ? (
            <p className="text-xs text-destructive tabular-nums truncate sm:text-sm">
              +{formatearMonto(category.exceso)} de exceso
            </p>
          ) : (
            <p className="text-xs text-primary tabular-nums truncate sm:text-sm">
              Quedan {formatearMonto(category.restante)}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
