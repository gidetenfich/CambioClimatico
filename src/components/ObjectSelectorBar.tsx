/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { OBJECT_SPECS, TargetObjectId } from '../types/sticker';

interface ObjectSelectorBarProps {
  activeObjectId: TargetObjectId;
  onSelectObject: (id: TargetObjectId) => void;
  stickerCounts: Record<TargetObjectId, number>;
}

const ObjectThumb: React.FC<{ id: TargetObjectId }> = ({ id }) => {
  if (id === 'chromebook') {
    return (
      <img
        src="/assets/thumb-chromebook.png"
        alt=""
        draggable={false}
        className="w-[46px] h-[46px] sm:w-[62px] sm:h-[62px] object-contain pointer-events-none select-none"
      />
    );
  }

  if (id === 'pixel') {
    return (
      <img
        src="/assets/thumb-pixel.png"
        alt=""
        draggable={false}
        className="w-[46px] h-[46px] sm:w-[62px] sm:h-[62px] object-contain pointer-events-none select-none"
      />
    );
  }

  return (
    <img
      src="/assets/thumb-mouthguard.png"
      alt=""
      draggable={false}
      className="w-[62px] h-[62px] object-contain pointer-events-none select-none"
    />
  );
};

export const ObjectSelectorBar: React.FC<ObjectSelectorBarProps> = ({
  activeObjectId,
  onSelectObject,
  stickerCounts,
}) => {
  const items: TargetObjectId[] = ['chromebook', 'pixel', 'mouthguard'];

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="flex items-center gap-2.5">
        {items.map((id) => {
          const spec = OBJECT_SPECS[id];
          const isActive = activeObjectId === id;
          const count = stickerCounts[id];
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectObject(id)}
              aria-pressed={isActive}
              title={`${spec.label} (${spec.dimensionsLabel})`}
              className={`relative w-[56px] h-[56px] sm:w-[74px] sm:h-[74px] flex items-center justify-center transition-colors duration-150 cursor-pointer bg-[#f5f5f5] ${
                isActive
                  ? 'border-2 border-[#141414] bg-white'
                  : 'border border-[#444444] hover:border-[#141414] hover:bg-white'
              }`}
            >
              <ObjectThumb id={id} />
              {count > 0 && (
                <span className="absolute top-1 right-1.5 text-[10px] font-bold tabular-nums text-[#141414] bg-[#9CE023] px-1 leading-tight border border-[#141414]">
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div className="flex items-center gap-2 text-xs text-zinc-600 whitespace-nowrap">
        <span className="font-semibold text-[#141414]">
          {OBJECT_SPECS[activeObjectId].label}
        </span>
        <span aria-hidden="true">·</span>
        <span className="tabular-nums">
          {OBJECT_SPECS[activeObjectId].dimensionsLabel}
        </span>
      </div>
    </div>
  );
};
