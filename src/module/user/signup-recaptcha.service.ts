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

    let assessment: protos.google.cloud.recaptchaenterprise.v1.IAssessment;
    try {
      const client = (this.client ??= new RecaptchaEnterpriseServiceClient());
      [assessment] = await client.createAssessment(
        {
          parent: client.projectPath(projectId),
          assessment: {
            event: { token, siteKey, expectedAction: SIGNUP_ACTION },
          },
        },
        { timeout: 5000 },
      );
    } catch {
      this.logger.error('Google reCAPTCHA assessment request failed.');
      throw new ServiceUnavailableException(unavailableMessage);
    }

    const score = assessment.riskAnalysis?.score;
    if (
      assessment.tokenProperties?.valid !== true ||
      assessment.tokenProperties.action !== SIGNUP_ACTION ||
      typeof score !== 'number' ||
      !Number.isFinite(score) ||
      score < minimumScore
    ) {
      throw new ForbiddenException(
        'Sign-up verification failed. Please try again.',
      );
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.client?.close();
  }
}
