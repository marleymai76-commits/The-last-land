import React from 'react';
import type { CropId, PlotTile } from '../types/game';

interface PlotSpriteProps {
  plot: PlotTile;
  now: number;
}

const CropVisual: React.FC<{ cropId: CropId; progress: number; ready: boolean }> = ({
  cropId,
  progress,
  ready,
}) => {
  const stage = ready ? 2 : progress < 0.35 ? 0 : 1;

  if (stage === 0) {
    return (
      <g>
        <ellipse cx="32" cy="48" rx="8" ry="3.5" fill="#4A2F1D" />
        <ellipse cx="52" cy="46" rx="8" ry="3.5" fill="#4A2F1D" />
        <ellipse cx="42" cy="54" rx="8" ry="3.5" fill="#4A2F1D" />
        <path d="M32 47 Q30 40 27 39 M32 47 Q35 40 37 39" stroke="#4ADE80" strokeWidth="2.3" strokeLinecap="round" fill="none" />
        <path d="M52 45 Q50 38 47 37 M52 45 Q55 38 57 37" stroke="#4ADE80" strokeWidth="2.3" strokeLinecap="round" fill="none" />
        <path d="M42 53 Q40 46 38 45 M42 53 Q45 46 46 45" stroke="#22C55E" strokeWidth="2.3" strokeLinecap="round" fill="none" />
      </g>
    );
  }

  if (cropId === 'wheat') {
    const h = stage === 2 ? 25 : 16;
    const headColor = stage === 2 ? '#FACC15' : '#84CC16';
    return (
      <g className={stage === 2 ? 'anim-harvest' : 'anim-sway'}>
        {[27, 37, 47, 57].map((x, idx) => {
          const yBase = idx % 2 === 0 ? 52 : 47;
          return (
            <g key={x}>
              <path
                d={`M${x} ${yBase} Q${x + (idx % 2 === 0 ? -2 : 2)} ${yBase - h / 2} ${x} ${yBase - h}`}
                stroke="#65A30D"
                strokeWidth="2.6"
                strokeLinecap="round"
                fill="none"
              />
              <ellipse
                cx={x}
                cy={yBase - h}
                rx="3.4"
                ry={stage === 2 ? '7' : '4.5'}
                fill={headColor}
                stroke="#854D0E"
                strokeWidth="1"
              />
            </g>
          );
        })}
      </g>
    );
  }

  if (cropId === 'tomato') {
    return (
      <g className={stage === 2 ? 'anim-harvest' : 'anim-sway'}>
        {[
          { x: 30, y: 49 },
          { x: 49, y: 46 },
          { x: 40, y: 55 },
        ].map((pos, idx) => (
          <g key={idx}>
            <path
              d={`M${pos.x} ${pos.y} L${pos.x} ${pos.y - 18}`}
              stroke="#15803D"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <circle cx={pos.x - 4.5} cy={pos.y - 12} r="4.8" fill="#22C55E" />
            <circle cx={pos.x + 4.5} cy={pos.y - 14} r="4.8" fill="#16A34A" />
            <circle cx={pos.x} cy={pos.y - 18} r="4.8" fill="#22C55E" />
            {stage === 2 ? (
              <>
                <circle cx={pos.x - 4} cy={pos.y - 10} r="3.6" fill="#EF4444" stroke="#7F1D1D" strokeWidth="0.9" />
                <circle cx={pos.x + 4} cy={pos.y - 12} r="3.4" fill="#EF4444" stroke="#7F1D1D" strokeWidth="0.9" />
              </>
            ) : (
              <circle cx={pos.x + 3} cy={pos.y - 12} r="2.4" fill="#BEF264" />
            )}
          </g>
        ))}
      </g>
    );
  }

  // Cactus
  return (
    <g className={stage === 2 ? 'anim-harvest' : 'anim-sway'}>
      <g>
        <rect x="37" y={stage === 2 ? 25 : 33} width="10" height={stage === 2 ? 28 : 20} rx="5" fill="#10B981" stroke="#065F46" strokeWidth="1.5" />
        <path d="M37 42 H30 V34" stroke="#10B981" strokeWidth="5.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <path d="M47 40 H54 V32" stroke="#10B981" strokeWidth="5.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        {stage === 2 && (
          <>
            <circle cx="42" cy="23" r="3.8" fill="#38BDF8" stroke="#0369A1" strokeWidth="1" />
            <circle cx="30" cy="32" r="2.4" fill="#FDE047" />
          </>
        )}
      </g>
    </g>
  );
};

export const PlotSprite: React.FC<PlotSpriteProps> = ({ plot, now }) => {
  if (plot.kind === 'rubble') {
    return (
      <svg viewBox="0 0 84 74" className="w-full h-full drop-shadow-md">
        {/* Arid soil cracks + ground shadow */}
        <path d="M12 58 Q26 54 34 62 M54 22 Q62 28 70 25" stroke="#2B1C12" strokeWidth="1.3" strokeLinecap="round" fill="none" opacity="0.7" />
        <ellipse cx="42" cy="56" rx="28" ry="10" fill="rgba(12,8,5,0.45)" />
        {plot.rubbleVariant === 0 && (
          <g>
            <polygon points="17,53 28,35 45,39 40,57" fill="#78716C" stroke="#1C1917" strokeWidth="1.6" />
            <polygon points="38,55 49,30 66,38 61,56" fill="#57534E" stroke="#1C1917" strokeWidth="1.6" />
            <circle cx="36" cy="48" r="7.5" fill="none" stroke="#D97706" strokeWidth="3.2" strokeDasharray="3.5 2" />
            <path d="M21 38 L34 27" stroke="#B45309" strokeWidth="2.8" strokeLinecap="round" />
            <polygon points="50,48 56,43 60,51" fill="#A8A29E" opacity="0.6" />
          </g>
        )}
        {plot.rubbleVariant === 1 && (
          <g>
            <rect x="19" y="42" width="25" height="13" rx="2" transform="rotate(-12 32 48)" fill="#9A3412" stroke="#1C1917" strokeWidth="1.6" />
            <polygon points="40,55 52,32 67,44 59,57" fill="#78716C" stroke="#1C1917" strokeWidth="1.6" />
            <path d="M25 36 L49 32" stroke="#D6D3D1" strokeWidth="2.6" strokeLinecap="round" />
            <circle cx="52" cy="46" r="5.5" fill="#57534E" stroke="#1C1917" strokeWidth="1.5" />
          </g>
        )}
        {plot.rubbleVariant === 2 && (
          <g>
            <polygon points="21,55 30,36 47,42 44,57" fill="#57534E" stroke="#1C1917" strokeWidth="1.6" />
            <rect x="38" y="38" width="24" height="15" rx="2" transform="rotate(8 50 46)" fill="#B45309" stroke="#1C1917" strokeWidth="1.6" />
            <circle cx="31" cy="50" r="6.5" fill="#78716C" stroke="#1C1917" strokeWidth="1.5" />
            <path d="M46 35 L60 27" stroke="#E7E5E4" strokeWidth="2.2" strokeLinecap="round" />
          </g>
        )}
      </svg>
    );
  }

  if (plot.kind === 'empty') {
    return (
      <svg viewBox="0 0 84 74" className="w-full h-full">
        {/* Revitalized olive-green oasis tufts */}
        <path d="M22 50 Q20 44 18 45 M24 50 Q26 43 28 45" stroke="#84CC16" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        <path d="M60 48 Q58 42 56 43 M62 48 Q64 41 66 43" stroke="#84CC16" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        {/* Rustic wood/metal perimeter fence */}
        <path d="M12 24 H72 M12 56 H72 M14 22 V58 M70 22 V58" stroke="#92400E" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M12 24 H72 M12 56 H72" stroke="#D97706" strokeWidth="1.1" strokeDasharray="6 4" opacity="0.7" />
        {/* Fence corner posts */}
        {[14, 42, 70].map((x) => (
          <g key={x}>
            <rect x={x - 2} y="19" width="4" height="7" rx="1" fill="#78350F" stroke="#292524" strokeWidth="1" />
            <rect x={x - 2} y="52" width="4" height="7" rx="1" fill="#78350F" stroke="#292524" strokeWidth="1" />
          </g>
        ))}
        {/* Center build plus reticle */}
        <circle cx="42" cy="40" r="10" fill="rgba(22, 101, 52, 0.45)" stroke="rgba(190, 242, 100, 0.55)" strokeWidth="1.4" strokeDasharray="3 2" />
        <path d="M42 35 V45 M37 40 H47" stroke="#ECFCCB" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }

  // 2.5D Buildings: taller viewBox (y starts at -8) + drop shadow so buildings rise past the tile top edge
  switch (plot.buildingId) {
    case 'farm_plot': {
      const crop = plot.crop;
      const progress = crop
        ? Math.min(1, Math.max(0, (now - crop.plantedAt) / Math.max(1, crop.durationMs)))
        : 0;
      const ready = crop ? now >= crop.endsAt : false;

      return (
        <svg viewBox="0 -6 84 80" className="w-full h-full overflow-visible drop-shadow-[0_6px_8px_rgba(0,0,0,0.45)]">
          <ellipse cx="42" cy="63" rx="30" ry="7" fill="rgba(0,0,0,0.38)" />
          <rect x="11" y="34" width="62" height="30" rx="5" fill="#78350F" stroke="#1C1917" strokeWidth="1.8" />
          <rect x="15" y="37" width="54" height="21" rx="3" fill="#452714" />
          <line x1="17" y1="44" x2="67" y2="44" stroke="#5C361E" strokeWidth="1.5" />
          <line x1="17" y1="51" x2="67" y2="51" stroke="#5C361E" strokeWidth="1.5" />
          <circle cx="14" cy="37" r="1.5" fill="#D6D3D1" />
          <circle cx="70" cy="37" r="1.5" fill="#D6D3D1" />
          {crop ? (
            <CropVisual cropId={crop.cropId} progress={progress} ready={ready} />
          ) : (
            <g opacity="0.6">
              <circle cx="30" cy="48" r="2" fill="#854D0E" />
              <circle cx="42" cy="48" r="2" fill="#854D0E" />
              <circle cx="54" cy="48" r="2" fill="#854D0E" />
            </g>
          )}
        </svg>
      );
    }

    case 'dew_collector': {
      const hasWater = (plot.generator?.storedCycles ?? 0) > 0;
      return (
        <svg viewBox="0 -8 84 82" className="w-full h-full overflow-visible drop-shadow-[0_6px_8px_rgba(0,0,0,0.45)]">
          <ellipse cx="42" cy="62" rx="25" ry="7" fill="rgba(0,0,0,0.38)" />
          <path d="M25 60 L35 24 M59 60 L49 24 M42 62 L42 29" stroke="#78716C" strokeWidth="3.2" strokeLinecap="round" />
          <rect x="32" y="41" width="20" height="18" rx="3" fill="#0284C7" stroke="#0F172A" strokeWidth="1.8" />
          <rect x="34.5" y="45" width="15" height={hasWater ? '11' : '5'} rx="1.5" fill="#38BDF8" />
          {/* Mesh funnel cone towering above */}
          <polygon points="18,19 66,19 49,34 35,34" fill="#0EA5E9" fillOpacity="0.88" stroke="#0F172A" strokeWidth="1.8" />
          <line x1="27" y1="19" x2="37" y2="34" stroke="#BAE6FD" strokeWidth="1.3" />
          <line x1="57" y1="19" x2="47" y2="34" stroke="#BAE6FD" strokeWidth="1.3" />
          {/* Glistening droplets */}
          <circle cx="42" cy="35" r="2.4" fill="#E0F2FE" className="anim-drip" />
          <circle cx="30" cy="17" r="1.6" fill="#FFFFFF" className="anim-spark" />
          <circle cx="54" cy="16" r="1.4" fill="#BAE6FD" className="anim-spark" />
        </svg>
      );
    }

    case 'furnace': {
      const isWorking = Boolean(plot.craft && now < plot.craft.endsAt);
      return (
        <svg viewBox="0 -8 84 82" className="w-full h-full overflow-visible drop-shadow-[0_6px_8px_rgba(0,0,0,0.45)]">
          <ellipse cx="42" cy="62" rx="25" ry="7" fill="rgba(0,0,0,0.4)" />
          <rect x="50" y="9" width="10" height="27" rx="2" fill="#57534E" stroke="#1C1917" strokeWidth="1.6" />
          <rect x="48" y="8" width="14" height="4.5" rx="1" fill="#78716C" stroke="#1C1917" strokeWidth="1.2" />
          {isWorking && (
            <g>
              <circle cx="55" cy="4" r="4.2" fill="#E7E5E4" fillOpacity="0.78" className="anim-smoke-1" />
              <circle cx="58" cy="2" r="5" fill="#D6D3D1" fillOpacity="0.65" className="anim-smoke-2" />
            </g>
          )}
          <path d="M21 60 V36 C21 22 61 22 61 36 V60 Z" fill="#C2410C" stroke="#1C1917" strokeWidth="1.8" />
          <path d="M21 44 H61" stroke="#7C2D12" strokeWidth="1.6" />
          <path d="M33 60 V48 C33 41 49 41 49 48 V60 Z" fill="#1C1917" />
          <path
            d="M36 59 Q41 46 46 59 Z"
            fill={isWorking ? '#FB923C' : '#9A3412'}
            className={isWorking ? 'anim-spark' : ''}
          />
        </svg>
      );
    }

    case 'workbench': {
      const isWorking = Boolean(plot.craft && now < plot.craft.endsAt);
      return (
        <svg viewBox="0 -8 84 82" className="w-full h-full overflow-visible drop-shadow-[0_6px_8px_rgba(0,0,0,0.45)]">
          <ellipse cx="42" cy="62" rx="27" ry="7" fill="rgba(0,0,0,0.38)" />
          <rect x="20" y="42" width="5" height="19" fill="#44403C" stroke="#1C1917" strokeWidth="1.5" />
          <rect x="59" y="42" width="5" height="19" fill="#44403C" stroke="#1C1917" strokeWidth="1.5" />
          <rect x="15" y="35" width="54" height="9" rx="2" fill="#78716C" stroke="#1C1917" strokeWidth="1.7" />
          <rect x="21" y="14" width="42" height="21" rx="2" fill="#57534E" stroke="#1C1917" strokeWidth="1.6" />
          <g className={isWorking ? 'anim-spin-slow' : ''}>
            <circle cx="42" cy="24.5" r="7" fill="#F59E0B" stroke="#78350F" strokeWidth="1.6" />
            <circle cx="42" cy="24.5" r="2.5" fill="#292524" />
          </g>
          {isWorking && (
            <g className="anim-spark">
              <circle cx="29" cy="33" r="2.2" fill="#FDE047" />
              <circle cx="55" cy="32" r="2.5" fill="#FB923C" />
            </g>
          )}
        </svg>
      );
    }

    case 'shelter':
      return (
        <svg viewBox="0 -10 84 84" className="w-full h-full overflow-visible drop-shadow-[0_6px_8px_rgba(0,0,0,0.45)]">
          <ellipse cx="42" cy="62" rx="29" ry="7" fill="rgba(0,0,0,0.4)" />
          {/* Chimney with cozy rising smoke */}
          <rect x="53" y="10" width="7" height="16" rx="1.5" fill="#57534E" stroke="#1C1917" strokeWidth="1.4" />
          <circle cx="56.5" cy="6" r="3.4" fill="#E7E5E4" fillOpacity="0.6" className="anim-smoke-1" />
          <circle cx="59" cy="4" r="4" fill="#D6D3D1" fillOpacity="0.45" className="anim-smoke-2" />
          {/* Cabin walls */}
          <rect x="17" y="33" width="50" height="28" rx="3" fill="#57534E" stroke="#1C1917" strokeWidth="1.8" />
          {/* Pitched roof rising past top border */}
          <polygon points="11,35 42,13 73,35" fill="#B45309" stroke="#1C1917" strokeWidth="1.8" />
          {/* Rooftop solar panel */}
          <polygon points="44,18 62,28 56,33 38,23" fill="#0284C7" stroke="#0F172A" strokeWidth="1.4" />
          {/* Warm lit doorway */}
          <rect x="35" y="42" width="14" height="19" rx="2" fill="#FBBF24" stroke="#1C1917" strokeWidth="1.5" />
          <circle cx="46" cy="51.5" r="1.4" fill="#78350F" />
          <rect x="21" y="41" width="9" height="9" rx="1.5" fill="#FDE68A" stroke="#1C1917" strokeWidth="1.3" />
        </svg>
      );

    case 'windmill':
      return (
        <svg viewBox="0 -12 84 86" className="w-full h-full overflow-visible drop-shadow-[0_6px_8px_rgba(0,0,0,0.45)]">
          <ellipse cx="42" cy="62" rx="20" ry="6" fill="rgba(0,0,0,0.38)" />
          <path d="M31 61 L39 20 H45 L53 61" fill="none" stroke="#78716C" strokeWidth="3" strokeLinejoin="round" />
          <line x1="34" y1="47" x2="50" y2="47" stroke="#78716C" strokeWidth="2.2" />
          <line x1="36" y1="34" x2="48" y2="34" stroke="#78716C" strokeWidth="2.2" />
          <g className="anim-spin-slow">
            <path d="M42 20 L42 0 L48 4 L44 20 Z" fill="#F59E0B" stroke="#1C1917" strokeWidth="1.3" />
            <path d="M42 20 L62 20 L58 26 L42 22 Z" fill="#D97706" stroke="#1C1917" strokeWidth="1.3" />
            <path d="M42 20 L42 40 L36 36 L40 20 Z" fill="#F59E0B" stroke="#1C1917" strokeWidth="1.3" />
            <path d="M42 20 L22 20 L26 14 L42 18 Z" fill="#D97706" stroke="#1C1917" strokeWidth="1.3" />
            <circle cx="42" cy="20" r="3.8" fill="#F5F5F4" stroke="#1C1917" strokeWidth="1.5" />
          </g>
        </svg>
      );

    case 'purifier':
      return (
        <svg viewBox="0 -10 84 84" className="w-full h-full overflow-visible drop-shadow-[0_6px_8px_rgba(0,0,0,0.45)]">
          <ellipse cx="42" cy="62" rx="27" ry="7" fill="rgba(0,0,0,0.38)" />
          <rect x="19" y="30" width="15" height="30" rx="4" fill="#0EA5E9" fillOpacity="0.85" stroke="#0F172A" strokeWidth="1.7" />
          <rect x="50" y="30" width="15" height="30" rx="4" fill="#0EA5E9" fillOpacity="0.85" stroke="#0F172A" strokeWidth="1.7" />
          <polygon points="26,12 58,12 62,28 22,28" fill="#0369A1" stroke="#0F172A" strokeWidth="1.7" />
          <line x1="42" y1="12" x2="42" y2="28" stroke="#7DD3FC" strokeWidth="1.3" />
          <line x1="24" y1="20" x2="60" y2="20" stroke="#7DD3FC" strokeWidth="1.3" />
          <circle cx="26.5" cy="45" r="2.4" fill="#E0F2FE" className="anim-drip" />
          <circle cx="57.5" cy="42" r="2.4" fill="#E0F2FE" className="anim-drip" />
        </svg>
      );

    case 'biodome':
      return (
        <svg viewBox="0 -10 84 84" className="w-full h-full overflow-visible drop-shadow-[0_6px_8px_rgba(0,0,0,0.45)]">
          <ellipse cx="42" cy="62" rx="30" ry="7" fill="rgba(0,0,0,0.4)" />
          <rect x="14" y="49" width="56" height="11" rx="3" fill="#44403C" stroke="#1C1917" strokeWidth="1.7" />
          <circle cx="31" cy="40" r="8.5" fill="#16A34A" />
          <circle cx="51" cy="39" r="9.5" fill="#22C55E" />
          <circle cx="42" cy="34" r="10.5" fill="#4ADE80" />
          <path d="M16 49 C16 17 68 17 68 49 Z" fill="#BAE6FD" fillOpacity="0.32" stroke="#E0F2FE" strokeWidth="1.8" />
          <path d="M42 19 V49 M24 30 L60 30 M20 41 L64 41" stroke="#E0F2FE" strokeOpacity="0.58" strokeWidth="1.3" />
        </svg>
      );

    default:
      return null;
  }
};
