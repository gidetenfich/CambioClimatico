/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { jsPDF } from 'jspdf';
import { OBJECT_SPECS, PlacedSticker, TargetObjectId } from '../types/sticker';

export interface PackedStickerPlacement {
  sticker: PlacedSticker;
  page: number;
  xMm: number;
  yMm: number;
  sizeMm: number;
}

export interface A4SheetPlan {
  pageCount: number;
  placements: PackedStickerPlacement[];
}

export const A4_WIDTH_MM = 210;
export const A4_HEIGHT_MM = 297;
const MARGIN_MM = 14;
const HEADER_HEIGHT_MM = 24;
const FOOTER_HEIGHT_MM = 12;
const GAP_MM = 8;
const LABEL_SPACE_MM = 6;

/**
 * Distributes placed stickers across A4 pages (210 x 297 mm) at their exact
 * real-world millimeter sizes using shelf packing.
 */
export function buildA4SheetPlan(stickers: PlacedSticker[]): A4SheetPlan {
  if (stickers.length === 0) {
    return { pageCount: 1, placements: [] };
  }

  // Sort tallest-first for tidy shelf packing
  const sorted = [...stickers].sort((a, b) => b.sizeMm - a.sizeMm);
  const maxContentX = A4_WIDTH_MM - MARGIN_MM;
  const maxContentY = A4_HEIGHT_MM - MARGIN_MM - FOOTER_HEIGHT_MM;

  const placements: PackedStickerPlacement[] = [];
  let page = 1;
  let cursorX = MARGIN_MM;
  let cursorY = MARGIN_MM + HEADER_HEIGHT_MM;
  let rowHeight = 0;

  for (const sticker of sorted) {
    const size = Math.min(Math.max(sticker.sizeMm, 12), A4_WIDTH_MM - MARGIN_MM * 2);

    if (cursorX + size > maxContentX) {
      cursorX = MARGIN_MM;
      cursorY += rowHeight + LABEL_SPACE_MM + GAP_MM;
      rowHeight = 0;
    }

    if (cursorY + size + LABEL_SPACE_MM > maxContentY) {
      page += 1;
      cursorX = MARGIN_MM;
      cursorY = MARGIN_MM + HEADER_HEIGHT_MM;
      rowHeight = 0;
    }

    placements.push({
      sticker,
      page,
      xMm: cursorX,
      yMm: cursorY,
      sizeMm: size,
    });

    cursorX += size + GAP_MM;
    if (size > rowHeight) {
      rowHeight = size;
    }
  }

  return { pageCount: page, placements };
}

export function exportStickersToA4Pdf(
  stickers: PlacedSticker[],
  activeObjectId: TargetObjectId,
  options: { includeCutGuides?: boolean } = {},
): void {
  const includeCutGuides = options.includeCutGuides ?? true;
  const plan = buildA4SheetPlan(stickers);
  const spec = OBJECT_SPECS[activeObjectId];

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  for (let p = 1; p <= plan.pageCount; p++) {
    if (p > 1) {
      doc.addPage('a4', 'portrait');
    }

    // Header
    doc.setFont('courier', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(20, 20, 20);
    doc.text('STICKER CLICKER // PRINT & CUT SHEET', MARGIN_MM, MARGIN_MM + 4);

    doc.setFont('courier', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(90, 90, 95);
    doc.text(
      `TARGET: ${spec.label.toUpperCase()} (${spec.dimensionsLabel})  ·  ${stickers.length} STICKER${stickers.length === 1 ? '' : 'S'}  ·  1:1 SCALE  ·  PAGE ${p}/${plan.pageCount}`,
      MARGIN_MM,
      MARGIN_MM + 10,
    );

    // 50 mm Real-Scale Calibration Ruler (Top Right)
    const rulerEndX = A4_WIDTH_MM - MARGIN_MM;
    const rulerStartX = rulerEndX - 50;
    const rulerY = MARGIN_MM + 6;
    doc.setDrawColor(35, 35, 40);
    doc.setLineWidth(0.35);
    doc.line(rulerStartX, rulerY, rulerEndX, rulerY);
    for (let mm = 0; mm <= 50; mm += 10) {
      const tx = rulerStartX + mm;
      const tickH = mm === 0 || mm === 50 ? 3 : 2;
      doc.line(tx, rulerY - tickH, tx, rulerY + tickH * 0.5);
    }
    doc.setFontSize(7);
    doc.setTextColor(70, 70, 75);
    doc.text('0', rulerStartX - 1, rulerY + 4.5);
    doc.text('50 mm SCALE CHECK', rulerEndX - 27, rulerY + 4.5);

    // Divider line
    doc.setDrawColor(215, 215, 220);
    doc.setLineWidth(0.25);
    doc.line(MARGIN_MM, MARGIN_MM + 15.5, A4_WIDTH_MM - MARGIN_MM, MARGIN_MM + 15.5);

    const pageItems = plan.placements.filter((item) => item.page === p);

    for (const item of pageItems) {
      const { xMm, yMm, sizeMm, sticker } = item;

      if (includeCutGuides) {
        doc.setDrawColor(185, 185, 195);
        doc.setLineWidth(0.2);
        doc.setLineDashPattern([1.5, 1.5], 0);
        doc.rect(xMm, yMm, sizeMm, sizeMm);
        doc.setLineDashPattern([], 0);

        // Corner trim ticks
        const tick = 2.2;
        doc.setDrawColor(90, 90, 100);
        doc.setLineWidth(0.25);
        // Top-left
        doc.line(xMm - 1.5, yMm, xMm + tick, yMm);
        doc.line(xMm, yMm - 1.5, xMm, yMm + tick);
        // Top-right
        doc.line(xMm + sizeMm - tick, yMm, xMm + sizeMm + 1.5, yMm);
        doc.line(xMm + sizeMm, yMm - 1.5, xMm + sizeMm, yMm + tick);
        // Bottom-left
        doc.line(xMm - 1.5, yMm + sizeMm, xMm + tick, yMm + sizeMm);
        doc.line(xMm, yMm + sizeMm - tick, xMm, yMm + sizeMm + 1.5);
        // Bottom-right
        doc.line(xMm + sizeMm - tick, yMm + sizeMm, xMm + sizeMm + 1.5, yMm + sizeMm);
        doc.line(xMm + sizeMm, yMm + sizeMm - tick, xMm + sizeMm, yMm + sizeMm + 1.5);
      }

      // Draw sticker image at exact millimeter size
      doc.addImage(sticker.dataUrl, 'PNG', xMm, yMm, sizeMm, sizeMm, undefined, 'FAST');

      // Size & prompt caption below each sticker
      doc.setFont('courier', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(95, 95, 105);
      const roundedMm = Math.round(sizeMm);
      const label = `${roundedMm}×${roundedMm}mm`;
      doc.text(label, xMm, yMm + sizeMm + 3.8);
    }

    // Footer tip
    doc.setFont('courier', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(120, 120, 125);
    doc.text(
      'PRINT AT 100% (ACTUAL SIZE) ON A4 STICKER PAPER OR CARDSTOCK — DO NOT SCALE TO FIT.',
      MARGIN_MM,
      A4_HEIGHT_MM - MARGIN_MM + 2,
    );
  }

  const fileSlug = `${activeObjectId}-stickers-a4.pdf`;
  doc.save(fileSlug);
}
