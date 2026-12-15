/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { OBJECT_SPECS, PlacedSticker, TargetObjectId } from '../types/sticker';
import {
  A4_HEIGHT_MM,
  A4_WIDTH_MM,
  buildA4SheetPlan,
  exportStickersToA4Pdf,
} from '../utils/pdfExport';
import { asmrAudio } from '../utils/asmrAudio';

interface PrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeObjectId: TargetObjectId;
  placedStickers: PlacedSticker[];
}

export const PrintModal: React.FC<PrintModalProps> = ({
  isOpen,
  onClose,
  activeObjectId,
  placedStickers,
}) => {
  const [includeCutGuides, setIncludeCutGuides] = useState(true);
  const [scope, setScope] = useState<'current' | 'all'>('current');

  const stickersToExport = useMemo(() => {
    if (scope === 'all') return placedStickers;
    return placedStickers.filter((s) => s.objectId === activeObjectId);
  }, [placedStickers, activeObjectId, scope]);

  const plan = useMemo(
    () => buildA4SheetPlan(stickersToExport),
    [stickersToExport],
  );

  if (!isOpen) return null;

  const spec = OBJECT_SPECS[activeObjectId];
  const pages = Array.from({ length: plan.pageCount }, (_, i) => i + 1);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="print-modal-title"
    >
      <div className="w-full max-w-3xl max-h-[92dvh] border border-[#1A1A1A] bg-white flex flex-col">
        {/* Modal Header */}
        <div className="px-5 py-3.5 border-b border-[#1A1A1A] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="print-modal-title" className="text-base font-bold text-[#141414]">
              A4 PRINT & CUT SHEET (1:1 REAL-LIFE SCALE)
            </h2>
            <p className="text-xs text-zinc-600">
              {spec.label} ({spec.dimensionsLabel}) · {stickersToExport.length} sticker
              {stickersToExport.length === 1 ? '' : 's'} · {plan.pageCount} A4 page
              {plan.pageCount === 1 ? '' : 's'} (210 × 297 mm)
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              asmrAudio.playUiClick('soft');
              onClose();
            }}
            className="px-3 py-1 text-xs border border-[#1A1A1A] bg-white hover:bg-zinc-100 cursor-pointer whitespace-nowrap"
          >
            CLOSE
          </button>
        </div>

        {/* Options Bar */}
        <div className="px-5 py-2.5 border-b border-zinc-200 bg-[#fafafa] flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                asmrAudio.playUiClick('soft');
                setScope('current');
              }}
              className={`px-2.5 py-1 border cursor-pointer whitespace-nowrap ${
                scope === 'current'
                  ? 'border-[#1A1A1A] bg-[#141414] text-white'
                  : 'border-zinc-300 bg-white text-zinc-700 hover:border-[#1A1A1A]'
              }`}
            >
              {spec.label} Only ({placedStickers.filter((s) => s.objectId === activeObjectId).length})
            </button>
            <button
              type="button"
              onClick={() => {
                asmrAudio.playUiClick('soft');
                setScope('all');
              }}
              className={`px-2.5 py-1 border cursor-pointer whitespace-nowrap ${
                scope === 'all'
                  ? 'border-[#1A1A1A] bg-[#141414] text-white'
                  : 'border-zinc-300 bg-white text-zinc-700 hover:border-[#1A1A1A]'
              }`}
            >
              All Objects ({placedStickers.length})
            </button>
          </div>

          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeCutGuides}
              onChange={(e) => {
                asmrAudio.playUiClick('soft');
                setIncludeCutGuides(e.target.checked);
              }}
              className="accent-[#141414]"
            />
            <span>Include dashed cut guides & trim marks</span>
          </label>
        </div>

        {/* A4 Preview Canvas */}
        <div className="flex-1 overflow-y-auto p-6 bg-zinc-100 flex flex-col items-center gap-6">
          {stickersToExport.length === 0 ? (
            <div className="w-full max-w-md border border-dashed border-zinc-400 bg-white p-8 text-center">
              <p className="text-sm font-semibold text-[#141414]">
                No stickers placed on {spec.label} yet
              </p>
              <p className="text-xs text-zinc-600 mt-1.5">
                Print a sticker on the left and drag it onto the 3D {spec.label.toLowerCase()} in
                the center to add it to your real-scale A4 sheet.
              </p>
            </div>
          ) : (
            pages.map((pageNum) => {
              const items = plan.placements.filter((p) => p.page === pageNum);
              return (
                <div
                  key={pageNum}
                  className="relative bg-white border border-[#1A1A1A] shadow-sm w-full max-w-[440px]"
                  style={{ aspectRatio: `${A4_WIDTH_MM} / ${A4_HEIGHT_MM}` }}
                >
                  {/* Sheet Header */}
                  <div
                    className="absolute text-[9px] text-[#141414] font-bold flex justify-between items-start"
                    style={{
                      left: `${(14 / A4_WIDTH_MM) * 100}%`,
                      right: `${(14 / A4_WIDTH_MM) * 100}%`,
                      top: `${(12 / A4_HEIGHT_MM) * 100}%`,
                    }}
                  >
                    <div>
                      <div>STICKER CLICKER // PRINT & CUT</div>
                      <div className="font-normal text-[7.5px] text-zinc-500">
                        {spec.label.toUpperCase()} ({spec.dimensionsLabel}) · PAGE {pageNum}/{plan.pageCount}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="border-b border-[#141414] w-20 h-2 ml-auto" />
                      <div className="font-normal text-[7px] text-zinc-500 mt-0.5">
                        50 mm SCALE CHECK
                      </div>
                    </div>
                  </div>

                  {/* Packed Stickers */}
                  {items.map((item) => (
                    <div
                      key={`${item.sticker.id}-${item.xMm}-${item.yMm}`}
                      className={`absolute flex items-center justify-center ${
                        includeCutGuides ? 'border border-dashed border-zinc-400' : ''
                      }`}
                      style={{
                        left: `${(item.xMm / A4_WIDTH_MM) * 100}%`,
                        top: `${(item.yMm / A4_HEIGHT_MM) * 100}%`,
                        width: `${(item.sizeMm / A4_WIDTH_MM) * 100}%`,
                        height: `${(item.sizeMm / A4_HEIGHT_MM) * 100}%`,
                      }}
                    >
                      <img
                        src={item.sticker.dataUrl}
                        alt={item.sticker.title}
                        className="w-full h-full object-contain"
                      />
                      <span className="absolute -bottom-3.5 left-0 text-[7.5px] text-zinc-500 tabular-nums whitespace-nowrap">
                        {Math.round(item.sizeMm)}×{Math.round(item.sizeMm)}mm
                      </span>
                    </div>
                  ))}
                </div>
              );
            })
          )}
        </div>

        {/* Footer Action */}
        <div className="px-4 sm:px-5 py-3 border-t border-[#1A1A1A] bg-white flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-zinc-500">
            Print PDF at 100% Actual Size on A4 paper for exact real-world dimensions.
          </span>
          <button
            type="button"
            disabled={stickersToExport.length === 0}
            onClick={() => {
              asmrAudio.playUiClick('print');
              exportStickersToA4Pdf(stickersToExport, activeObjectId, {
                includeCutGuides,
              });
              onClose();
            }}
            className="px-5 py-2 rounded-xl border border-[#1A1A1A] bg-[#9CE023] text-[#141414] text-xs font-bold tracking-wider hover:bg-[#8ed01b] disabled:opacity-40 cursor-pointer whitespace-nowrap"
          >
            DOWNLOAD A4 PDF
          </button>
        </div>
      </div>
    </div>
  );
};
