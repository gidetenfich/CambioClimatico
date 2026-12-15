/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BackgroundSticker, OBJECT_SPECS, PlacedSticker, TargetObjectId } from '../types/sticker';
import { asmrAudio } from '../utils/asmrAudio';
import { downloadStickerPng } from '../utils/stickerRasterizer';

interface StickerInspectorDockProps {
  activeObjectId: TargetObjectId;
  selectedSticker: PlacedSticker | null;
  selectedBgSticker: BackgroundSticker | null;
  onUpdateSize: (id: string, sizeMm: number) => void;
  onUpdateRotation: (id: string, rotationDeg: number) => void;
  onUpdateBgSize: (id: string, sizePx: number) => void;
  onUpdateBgRotation: (id: string, rotationDeg: number) => void;
  onPickUpSticker: (id: string, clientX?: number, clientY?: number) => void;
  onPickUpBgSticker: (id: string, clientX?: number, clientY?: number) => void;
  onRemoveSticker: (id: string) => void;
  onRemoveBgSticker: (id: string) => void;
  onDeselect: () => void;
}

export const StickerInspectorDock: React.FC<StickerInspectorDockProps> = ({
  activeObjectId,
  selectedSticker,
  selectedBgSticker,
  onUpdateSize,
  onUpdateRotation,
  onUpdateBgSize,
  onUpdateBgRotation,
  onPickUpSticker,
  onPickUpBgSticker,
  onRemoveSticker,
  onRemoveBgSticker,
  onDeselect,
}) => {
  const spec = OBJECT_SPECS[activeObjectId];

  if (!selectedSticker && !selectedBgSticker) {
    return null;
  }

  const isBg = !selectedSticker && selectedBgSticker !== null;
  const activeId = selectedSticker ? selectedSticker.id : selectedBgSticker!.id;
  const activeTitle = selectedSticker ? selectedSticker.title : selectedBgSticker!.title;
  const activeDataUrl = selectedSticker ? selectedSticker.dataUrl : selectedBgSticker!.dataUrl;
  const sizeValue = selectedSticker ? selectedSticker.sizeMm : selectedBgSticker!.sizePx;
  const sizeMin = isBg ? 36 : spec.minStickerMm;
  const sizeMax = isBg ? 220 : spec.maxStickerMm;
  const sizeUnit = isBg ? 'px' : 'mm';
  const rotationDeg = selectedSticker ? selectedSticker.rotationDeg : selectedBgSticker!.rotationDeg;

  return (
    <div className="pointer-events-auto border border-[#1A1A1A] bg-white px-4 py-2.5 flex flex-wrap items-center gap-4 shadow-[0_3px_0_rgba(20,20,20,0.08)]">
      <div className="flex items-center gap-2 min-w-0">
        <img
          src={activeDataUrl}
          alt={activeTitle}
          className="w-7 h-7 object-contain border border-zinc-200 bg-[#fafafa] p-0.5 shrink-0"
        />
        <span className="text-xs font-semibold text-[#141414] truncate max-w-[120px]">
          {activeTitle}
        </span>
      </div>

      <div className="h-4 w-px bg-zinc-200 hidden sm:block" />

      <label className="flex items-center gap-2 text-xs text-[#141414]">
        <span className="text-zinc-500">SIZE</span>
        <input
          type="range"
          min={sizeMin}
          max={sizeMax}
          step={1}
          value={Math.round(sizeValue)}
          onChange={(e) => {
            asmrAudio.playSliderTick();
            const val = Number(e.target.value);
            if (isBg) onUpdateBgSize(activeId, val);
            else onUpdateSize(activeId, val);
          }}
          className="w-24 accent-[#141414] cursor-pointer"
        />
        <span className="tabular-nums font-semibold w-12 text-right">
          {Math.round(sizeValue)}
          {sizeUnit}
        </span>
      </label>

      <label className="flex items-center gap-2 text-xs text-[#141414]">
        <span className="text-zinc-500">ROTATE</span>
        <input
          type="range"
          min={-180}
          max={180}
          step={1}
          value={Math.round(rotationDeg)}
          onChange={(e) => {
            asmrAudio.playSliderTick();
            const val = Number(e.target.value);
            if (isBg) onUpdateBgRotation(activeId, val);
            else onUpdateRotation(activeId, val);
          }}
          className="w-24 accent-[#141414] cursor-pointer"
        />
        <span className="tabular-nums font-semibold w-10 text-right">
          {Math.round(rotationDeg)}°
        </span>
      </label>

      <div className="flex items-center gap-2 ml-auto">
        <button
          type="button"
          onClick={(e) => {
            if (isBg) onPickUpBgSticker(activeId, e.clientX, e.clientY);
            else onPickUpSticker(activeId, e.clientX, e.clientY);
          }}
          title="Lift sticker back onto mouse to reposition"
          className="px-2.5 py-1 text-xs border border-[#1A1A1A] bg-white text-[#141414] font-medium hover:bg-zinc-100 transition-colors cursor-pointer whitespace-nowrap"
        >
          PICK UP
        </button>
        <button
          type="button"
          onClick={() => {
            asmrAudio.playUiClick('pill');
            void downloadStickerPng(activeDataUrl, activeTitle);
          }}
          title="Save sticker as PNG"
          className="px-2.5 py-1 text-xs border border-[#1A1A1A] bg-white text-[#141414] font-medium hover:bg-zinc-100 transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1"
        >
          <svg
            width="10"
            height="10"
            viewBox="0 0 12 12"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M6 2V8.5M6 8.5L3.5 6M6 8.5L8.5 6M2 10H10"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span>SAVE PNG</span>
        </button>
        <button
          type="button"
          onClick={() => {
            asmrAudio.playUiClick('pill');
            if (isBg) onRemoveBgSticker(activeId);
            else onRemoveSticker(activeId);
          }}
          className="px-2.5 py-1 text-xs border border-red-300 text-red-700 hover:bg-red-50 transition-colors cursor-pointer whitespace-nowrap"
        >
          REMOVE
        </button>
        <button
          type="button"
          onClick={() => {
            asmrAudio.playUiClick('pill');
            onDeselect();
          }}
          className="px-2.5 py-1 text-xs border border-[#1A1A1A] bg-[#9CE023] text-[#141414] font-semibold hover:bg-[#8ed01b] transition-colors cursor-pointer whitespace-nowrap"
        >
          DONE
        </button>
      </div>
    </div>
  );
};
