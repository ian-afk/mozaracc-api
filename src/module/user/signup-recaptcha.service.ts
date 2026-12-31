import { RecaptchaEnterpriseServiceClient } from '@google-cloud/recaptcha-enterprise';
import type { protos } from '@google-cloud/recaptcha-enterprise';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  OnModuleDestroy,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

const SIGNUP_ACTION = 'signup';
const ASSESSMENT_TIMEOUT_MS = 5000;
type Assessment = protos.google.cloud.recaptchaenterprise.v1.IAssessment;

@Injectable()
export class SignupRecaptchaService implements OnModuleDestroy {
  private readonly logger = new Logger(SignupRecaptchaService.name);
  private client?: RecaptchaEnterpriseServiceClient;

  constructor(private readonly config: ConfigService) {}

  async verify(token: string): Promise<void> {
    if (!token.trim()) {
      throw new BadRequestException('reCAPTCHA token is required.');
    }

    const projectId = this.config.get<string>('RECAPTCHA_PROJECT_ID')?.trim();
    const siteKey = this.config.get<string>('RECAPTCHA_SITE_KEY')?.trim();
    const apiKey = this.config.get<string>('RECAPTCHA_API_KEY')?.trim();
    const minimumScore = Number(
      this.config.get<string>('RECAPTCHA_MIN_SCORE')?.trim() || '0.5',
    );
    const unavailableMessage =
      'Sign-up verification is temporarily unavailable.';

    if (
      !projectId ||
      !siteKey ||
      !Number.isFinite(minimumScore) ||
      minimumScore < 0 ||
      minimumScore > 1
    ) {
      this.logger.error(
        'Sign-up reCAPTCHA configuration is missing or invalid.',
      );
      throw new ServiceUnavailableException(unavailableMessage);
    }

    const event = { token, siteKey, expectedAction: SIGNUP_ACTION };
    let assessment: Assessment;
    try {
      if (apiKey) {
        assessment = await this.createRestAssessment(projectId, apiKey, event);
      } else {
        const client = (this.client ??= new RecaptchaEnterpriseServiceClient());
        [assessment] = await client.createAssessment(
          {
            parent: client.projectPath(projectId),
            assessment: { event },
          },
          { timeout: ASSESSMENT_TIMEOUT_MS },
        );
      }
    } catch {
      this.logger.error('Google reCAPTCHA assessment request failed.');
      throw new ServiceUnavailableException(unavailableMessage);
    }

    const tokenProperties = assessment.tokenProperties;
    const score = assessment.riskAnalysis?.score;
    let rejection: string;
    if (tokenProperties?.valid !== true) {
      const reason = tokenProperties?.invalidReason;
      const invalidReason =
        (typeof reason === 'string' && /^[A-Z_]{1,40}$/.test(reason)) ||
        (typeof reason === 'number' && Number.isSafeInteger(reason))
          ? reason
          : 'unavailable';
      rejection = `invalid token (Google reason: ${invalidReason})`;
    } else if (tokenProperties.action !== SIGNUP_ACTION) {
      rejection = 'action mismatch';
    } else if (typeof score !== 'number' || !Number.isFinite(score)) {
      rejection = 'missing or invalid score';
    } else if (score < minimumScore) {
      rejection = `score ${score} below minimum ${minimumScore}`;
    } else {
      return;
    }

    this.logger.warn(
      `Google reCAPTCHA signup assessment rejected: ${rejection}.`,
    );
    throw new ForbiddenException(
      'Sign-up verification failed. Please try again.',
    );
  }

  private async createRestAssessment(
    projectId: string,
    apiKey: string,
    event: protos.google.cloud.recaptchaenterprise.v1.IEvent,
  ): Promise<Assessment> {
    const url = `https://recaptchaenterprise.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/assessments`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
      },
      body: JSON.stringify({ event }),
      redirect: 'error',
      signal: AbortSignal.timeout(ASSESSMENT_TIMEOUT_MS),
    });

    if (!response.ok) {
      await response.body?.cancel();
      throw new Error('Google rejected the assessment request.');
    }

    const assessment: unknown = await response.json();
    if (
      !assessment ||
      typeof assessment !== 'object' ||
      Array.isArray(assessment)
    ) {
      throw new Error('Google returned an invalid assessment.');
    }
    return assessment;
  }

  async onModuleDestroy(): Promise<void> {
    await this.client?.close();
  }
}
