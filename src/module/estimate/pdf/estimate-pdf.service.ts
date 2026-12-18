import { Injectable } from '@nestjs/common';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buffer } from 'node:stream/consumers';
import PDFDocument from 'pdfkit';
import type { Estimate } from '../entity/estimate.entity';
import { calculateEstimatePricing } from './estimate-pricing';

const assets = join(__dirname, 'templates');
const navy = '#0d2640';
const muted = '#526274';
const margin = 46;
const gap = 14;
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
      margin,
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
    pdf.image(this.logo, margin, margin + 10, { width: 188 });
    pdf.font('Bold').fontSize(20).fillColor(navy);
    pdf.text('SERVICE ESTIMATE', margin, margin, { width, align: 'right' });
    pdf.font('Regular').fontSize(9).fillColor(muted);
    pdf.text(`Estimate No.: ${estimate.estimateNo}\nDate: ${date}`, {
      width,
      align: 'right',
      lineGap: 3,
    });
    pdf.moveDown();
    pdf
      .moveTo(margin, pdf.y)
      .lineTo(margin + width, pdf.y)
      .strokeColor(navy)
      .stroke();
    pdf.y += 18;

    this.columns(pdf, ['PREPARED BY', 'PREPARED FOR'], width, 'Bold', 9, navy);
    pdf.y += 4;
    this.columns(
      pdf,
      [
        'Mozar Accounting\nOutsourced Accounting & Fractional CFO Services',
        `${estimate.name}\nIndustry: ${estimate.industry}\nAccounting software: ${estimate.software}`,
      ],
      width,
      'Regular',
      10,
      muted,
    );
    pdf.y += 20;

    this.columns(
      pdf,
      [
        'SELECTED PLAN',
        'TRANSACTIONS / MONTH',
        'CLIENT ANNUAL REVENUE',
        'BILLING',
      ],
      width,
      'Bold',
      8,
      muted,
    );
    pdf.y += 4;
    this.columns(
      pdf,
      [
        pricing?.plan ?? 'Not recorded',
        estimate.noOfTransaction.toLocaleString('en-US'),
        estimate.clientAnnualRev || 'Not specified',
        'Monthly subscription',
      ],
      width,
      'Bold',
      10,
      navy,
    );
    pdf.y += 22;

    pdf.font('Bold').fontSize(13).fillColor(navy).text('Scope of Services');
    pdf.y += 9;
    const headers = ['CORE SERVICES', 'REPORTS', 'FRACTIONAL CFO SERVICES'];
    const services = [
      estimate.coreServices,
      estimate.reportsNeeded,
      estimate.cfoServices,
    ].map((items) => (items?.length ? items : ['None selected']));
    const rowCount = Math.max(...services.map((items) => items.length));

    this.columns(pdf, headers, width, 'Bold', 8, navy);
    pdf.y += 5;
    for (let row = 0; row < rowCount; row++) {
      const values = services.map((items) => items[row] ?? '');
      pdf.font('Regular').fontSize(9);
      const columnWidth = (width - 2 * gap) / 3;
      const rowHeight = Math.max(
        ...values.map((value) =>
          pdf.heightOfString(value, { width: columnWidth }),
        ),
      );
      if (pdf.y + rowHeight > pdf.page.maxY()) {
        pdf.addPage();
        this.columns(pdf, headers, width, 'Bold', 8, navy);
        pdf.y += 5;
      }
      this.columns(pdf, values, width, 'Regular', 9, muted);
      pdf.y += 6;
    }

    if (pdf.y + 123 > pdf.page.maxY()) pdf.addPage();
    pdf.y += 14;
    pdf.font('Bold').fontSize(13).fillColor(navy).text('Estimated Fee');
    const feeTop = pdf.y + 9;
    pdf.roundedRect(margin, feeTop, width, 66, 5).fill(navy);
    pdf.font('Bold').fontSize(11).fillColor('#ffffff');
    const feePlan = pricing
      ? `${pricing.plan} Plan - Monthly Subscription`
      : 'Monthly Subscription';
    pdf.text(feePlan, margin + 12, feeTop + 13, { width: 274 });
    pdf
      .font('Regular')
      .fontSize(8)
      .text(feeDescription, margin + 12, pdf.y + 4, { width: 274 });
    const feeText =
      pricing || hasSavedPrice
        ? `${formatCurrency.format(monthlyFee)} / mo`
        : 'Not specified';
    const feeRight = { width: 200, align: 'right' as const };
    pdf
      .font('Bold')
      .fontSize(15)
      .text(feeText, margin + width - 212, feeTop + 14, feeRight);
    pdf
      .font('Regular')
      .fontSize(8)
      .text('USD, billed monthly', { ...feeRight });
    pdf.x = margin;
    pdf.y = feeTop + 84;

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
      const footer = `Mozar Accounting  |  Thank you for considering us as your accounting partner.  |  ${page + 1} / ${count}`;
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

  private columns(
    pdf: PDFKit.PDFDocument,
    values: string[],
    width: number,
    font: 'Regular' | 'Bold',
    size: number,
    color: string,
  ): void {
    const top = pdf.y;
    const columnWidth = (width - gap * (values.length - 1)) / values.length;
    let bottom = top;
    pdf.font(font).fontSize(size).fillColor(color);
    for (const [index, value] of values.entries()) {
      pdf.text(value, margin + index * (columnWidth + gap), top, {
        width: columnWidth,
      });
      bottom = Math.max(bottom, pdf.y);
    }
    pdf.x = margin;
    pdf.y = bottom;
  }
}
