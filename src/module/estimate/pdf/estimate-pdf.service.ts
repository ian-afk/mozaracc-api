import { Injectable } from '@nestjs/common';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buffer } from 'node:stream/consumers';
import PDFDocument from 'pdfkit';
import type { Estimate } from '../entity/estimate.entity';
import { calculateEstimatePricing } from './estimate-pricing';

const assets = join(__dirname, 'templates');
const navy = '#0d2640';
const muted = '#666666';
const ink = '#222222';
const rule = '#cbd2db';
const margin = 48;
const gap = 12;
const planColors: Partial<Record<string, string>> = {
  Starter: '#051c65',
  Essentials: '#811316',
  Enterprise: '#1f5719',
  Bronze: '#ab6644',
  Silver: '#6d6d6d',
  Gold: '#a36810',
  Diamond: '#5d84b4',
};
const formatCurrency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

const terms = [
  'This estimate reflects the company profile, monthly transaction volume, and services selected.',
  'Fees are quoted in US dollars and billed as a monthly subscription.',
  'Final pricing may change after a review of the client’s accounting records and transaction volume.',
  'This document is an estimate and does not constitute a binding contract or invoice.',
];

@Injectable()
export class EstimatePdfService {
  private readonly logo = readFileSync(join(assets, 'mozar-logo.png'));
  private readonly regular = readFileSync(join(assets, 'DejaVuSans.ttf'));
  private readonly bold = readFileSync(join(assets, 'DejaVuSans-Bold.ttf'));

  async generate(estimate: Estimate): Promise<Buffer> {
    const pdf = new PDFDocument({
      size: 'A4',
      margins: { top: 35, right: margin, bottom: 48, left: margin },
      bufferPages: true,
      info: {
        Title: `${estimate.estimateNo} - Mozar Accounting`,
        Author: 'Mozar Accounting',
      },
    });
    pdf.registerFont('Regular', this.regular);
    pdf.registerFont('Bold', this.bold);

    const width = pdf.page.width - margin * 2;
    const pricing = calculateEstimatePricing({
      coreServices: estimate.coreServices ?? null,
      cfoServices: estimate.cfoServices ?? null,
      clientAnnualRev: estimate.clientAnnualRev ?? null,
      noOfTransaction: estimate.noOfTransaction,
    });
    const savedPrice = Number(estimate.price);
    const hasSavedPrice = estimate.price.trim() && Number.isFinite(savedPrice);
    const monthlyFee = pricing ? pricing.totalCents / 100 : savedPrice;
    const feeDescription =
      pricing?.core && pricing.cfo
        ? `${pricing.core.name} ${formatCurrency.format(pricing.core.cents / 100)} + ${pricing.cfo.name} ${formatCurrency.format(pricing.cfo.cents / 100)}`
        : 'Core services, reports and Fractional CFO services as listed above';

    const date = estimate.createdAt.toLocaleDateString('en-US', {
      dateStyle: 'long',
      timeZone: 'Asia/Manila',
    });
    const headerTop = pdf.y;
    pdf.image(this.logo, margin, headerTop + 15, { width: 196 });
    pdf.font('Bold').fontSize(21).fillColor(navy);
    pdf.text('SERVICE ESTIMATE', margin, headerTop, { width, align: 'right' });
    pdf.y += 6;
    pdf.font('Regular').fontSize(10).fillColor(muted);
    pdf.text(`Estimate No.: ${estimate.estimateNo}\nDate: ${date}`, {
      width,
      align: 'right',
      lineGap: 3,
    });
    pdf.y += 10;
    pdf
      .moveTo(margin, pdf.y)
      .lineTo(margin + width, pdf.y)
      .lineWidth(1.8)
      .strokeColor(navy)
      .stroke();
    pdf.y += 16;

    const preparedTop = pdf.y;
    const preparedWidth = (width - 26) / 2;
    const prepared = [
      [
        'PREPARED BY',
        'Mozar Accounting',
        'Outsourced Accounting & Fractional CFO Services',
      ],
      [
        'PREPARED FOR',
        estimate.name,
        `Industry: ${estimate.industry}\nAccounting software: ${estimate.software}`,
      ],
    ];
    let preparedBottom = preparedTop;
    for (const [index, [label, name, details]] of prepared.entries()) {
      const x = margin + index * (preparedWidth + 26);
      pdf
        .font('Bold')
        .fontSize(9.5)
        .fillColor(navy)
        .text(label, x, preparedTop, { width: preparedWidth });
      pdf
        .fontSize(11)
        .fillColor(ink)
        .text(name, x, pdf.y + 3, { width: preparedWidth });
      pdf
        .font('Regular')
        .fontSize(10)
        .fillColor(muted)
        .text(details, x, pdf.y + 3, { width: preparedWidth, lineGap: 2 });
      preparedBottom = Math.max(preparedBottom, pdf.y);
    }
    pdf.x = margin;
    pdf.y = preparedBottom;
    pdf.y += 20;

    const summary = [
      [
        'SELECTED PLAN',
        pricing?.plan.toUpperCase() ?? 'Not recorded',
        planColors[pricing?.plan ?? ''] ?? ink,
      ],
      [
        'TRANSACTIONS / MONTH',
        estimate.noOfTransaction.toLocaleString('en-US'),
        ink,
      ],
      [
        'CLIENT ANNUAL REVENUE',
        estimate.clientAnnualRev || 'Not specified',
        ink,
      ],
      ['BILLING', 'Monthly subscription', ink],
    ];
    const summaryTop = pdf.y;
    const summaryWidth = (width - 24 - gap * 3) / 4;
    pdf.font('Bold').fontSize(10);
    const summaryHeight =
      39 +
      Math.max(
        ...summary.map(([, value]) =>
          pdf.heightOfString(value, { width: summaryWidth }),
        ),
      );
    pdf
      .roundedRect(margin, summaryTop, width, summaryHeight, 6)
      .fill('#f1f3f6');
    for (const [index, [label, value, color]] of summary.entries()) {
      const x = margin + 12 + index * (summaryWidth + gap);
      pdf
        .fontSize(7)
        .fillColor(muted)
        .text(label, x, summaryTop + 12, { width: summaryWidth });
      pdf
        .fontSize(10)
        .fillColor(color)
        .text(value, x, summaryTop + 27, { width: summaryWidth });
    }
    pdf.x = margin;
    pdf.y = summaryTop + summaryHeight;
    pdf.y += 22;

    this.sectionHeading(pdf, 'Scope of Services', width);
    const headers = ['CORE SERVICES', 'REPORTS', 'FRACTIONAL CFO SERVICES'];
    const services = [
      estimate.coreServices,
      estimate.reportsNeeded,
      estimate.cfoServices,
    ].map((items) => (items?.length ? items : [null]));
    const rowCount = Math.max(...services.map((items) => items.length));
    const columnWidth = (width - 2 * gap) / 3;
    const drawScopeHeaders = () => {
      const top = pdf.y;
      for (const [index, header] of headers.entries()) {
        const x = margin + index * (columnWidth + gap);
        pdf.rect(x, top, columnWidth, 20).fill(navy);
        pdf
          .font('Bold')
          .fontSize(7.2)
          .fillColor('#ffffff')
          .text(header, x + 7, top + 5, { width: columnWidth - 14 });
      }
      return headers.map(() => top + 20);
    };
    let rowTops = drawScopeHeaders();
    for (let row = 0; row < rowCount; row++) {
      const values = services.map((items) => items[row]);
      pdf.font('Regular').fontSize(7.2);
      const heights = values.map((value) =>
        value === undefined
          ? 0
          : 10 +
            pdf.heightOfString(value ?? 'None selected', {
              width: columnWidth - 21,
            }),
      );
      if (
        heights.some(
          (height, index) =>
            height && rowTops[index] + height > pdf.page.maxY(),
        )
      ) {
        pdf.addPage();
        rowTops = drawScopeHeaders();
      }
      for (const [index, value] of values.entries()) {
        if (value === undefined) continue;
        const x = margin + index * (columnWidth + gap);
        const y = rowTops[index] + 5;
        if (value !== null) {
          pdf
            .font('Bold')
            .fontSize(7.2)
            .fillColor('#2d6740')
            .text('✓', x + 4, y, { lineBreak: false });
        }
        pdf
          .font('Regular')
          .fontSize(7.2)
          .fillColor(value === null ? muted : ink)
          .text(value ?? 'None selected', x + (value === null ? 3 : 18), y, {
            width: columnWidth - 21,
          });
        rowTops[index] += heights[index];
        pdf
          .moveTo(x, rowTops[index])
          .lineTo(x + columnWidth, rowTops[index])
          .lineWidth(0.5)
          .strokeColor(rule)
          .stroke();
      }
    }

    pdf.x = margin;
    pdf.y = Math.max(...rowTops) + 22;
    if (pdf.y + 86 > pdf.page.maxY()) pdf.addPage();
    this.sectionHeading(pdf, 'Estimated Fee', width);
    const feeTop = pdf.y;
    pdf.roundedRect(margin, feeTop, width, 59, 5).fill(navy);
    pdf.font('Bold').fontSize(9).fillColor('#ffffff');
    const feePlan = pricing
      ? `${pricing.plan} Plan - Monthly Subscription`
      : 'Monthly Subscription';
    pdf.text(feePlan, margin + 16, feeTop + 15, { width: 268 });
    pdf
      .font('Regular')
      .fontSize(7)
      .text(feeDescription, margin + 16, pdf.y + 5, { width: 268 });
    const feeText =
      pricing || hasSavedPrice
        ? `${formatCurrency.format(monthlyFee)} / mo`
        : 'Not specified';
    const feeRight = { width: 200, align: 'right' as const };
    pdf.font('Bold').fontSize(20);
    if (pdf.widthOfString(feeText) > feeRight.width) pdf.fontSize(16);
    pdf.text(feeText, margin + width - 216, feeTop + 10, feeRight);
    pdf
      .font('Regular')
      .fontSize(7)
      .text('USD, billed monthly', { ...feeRight });
    pdf.x = margin;
    pdf.y = feeTop + 77;

    if (pdf.y + 94 > pdf.page.maxY()) pdf.addPage();
    pdf.font('Bold').fontSize(10).fillColor(navy).text('Notes & Terms');
    pdf
      .moveDown(0.4)
      .font('Regular')
      .fontSize(8)
      .fillColor(muted)
      .list(terms, { lineGap: 3 });

    const { count } = pdf.bufferedPageRange();
    for (let page = 0; page < count; page++) {
      pdf.switchToPage(page);
      const footer =
        'Mozar Accounting | Thank you for considering us as your accounting partner.';
      pdf.font('Regular').fontSize(7).fillColor(muted);
      pdf.text(
        footer,
        (pdf.page.width - pdf.widthOfString(footer)) / 2,
        pdf.page.maxY() + 15,
        {
          lineBreak: false,
        },
      );
    }

    const output = buffer(pdf);
    pdf.end();
    return output;
  }

  private sectionHeading(
    pdf: PDFKit.PDFDocument,
    title: string,
    width: number,
  ): void {
    pdf.font('Bold').fontSize(11).fillColor(navy).text(title);
    const y = pdf.y + 4;
    pdf
      .moveTo(margin, y)
      .lineTo(margin + width, y)
      .lineWidth(0.6)
      .strokeColor(rule)
      .stroke();
    pdf.y = y + 12;
  }
}
