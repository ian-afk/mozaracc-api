import { Injectable } from '@nestjs/common';
import Handlebars from 'handlebars';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import puppeteer from 'puppeteer';
import type { Estimate } from '../entity/estimate.entity';
import { calculateEstimatePricing } from './estimate-pricing';

const templateDir = join(__dirname, 'templates');
const formatCurrency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

@Injectable()
export class EstimatePdfService {
  private readonly template = Handlebars.compile(
    readFileSync(join(templateDir, 'estimate.hbs'), 'utf8'),
  );
  private readonly styles = readFileSync(
    join(templateDir, 'estimate.css'),
    'utf8',
  );
  private readonly logo = `data:image/webp;base64,${readFileSync(join(templateDir, 'mozar-logo.webp'), 'base64')}`;

  renderHtml(estimate: Estimate): string {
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

    return this.template({
      styles: this.styles,
      logo_uri: this.logo,
      estimate_reference: estimate.estimateNo,
      estimate_date: estimate.createdAt.toLocaleDateString('en-US', {
        dateStyle: 'long',
        timeZone: 'Asia/Manila',
      }),
      client_name: estimate.name,
      industry: estimate.industry,
      software: estimate.software,
      transactions: estimate.noOfTransaction.toLocaleString('en-US'),
      annual_revenue: estimate.clientAnnualRev || 'Not specified',
      core_services: estimate.coreServices,
      reports: estimate.reportsNeeded,
      cfo_services: estimate.cfoServices,
      plan_name: pricing?.plan ?? 'Not recorded',
      plan_class: pricing ? `plan-${pricing.plan.toLowerCase()}` : '',
      fee_plan: pricing
        ? `${pricing.plan} Plan - Monthly Subscription`
        : 'Monthly Subscription',
      fee_description: feeDescription,
      monthly_fee:
        pricing || hasSavedPrice
          ? `${formatCurrency.format(monthlyFee)} / mo`
          : 'Not specified',
    });
  }

  async generate(estimate: Estimate): Promise<Buffer> {
    const html = this.renderHtml(estimate);
    const browser = await puppeteer.launch({
      headless: true,
      executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
      handleSIGHUP: false,
      handleSIGINT: false,
      handleSIGTERM: false,
      args: process.env.PUPPETEER_NO_SANDBOX === 'true' ? ['--no-sandbox'] : [],
    });

    try {
      const page = await browser.newPage();
      await page.setJavaScriptEnabled(false);
      await page.setContent(html, { waitUntil: 'load' });

      return Buffer.from(
        await page.pdf({
          preferCSSPageSize: true,
          printBackground: true,
        }),
      );
    } finally {
      await browser.close();
    }
  }
}
