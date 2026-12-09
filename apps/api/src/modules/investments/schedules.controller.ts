import { Controller, Headers, Logger, Post, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiExcludeController } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { Public } from '../../common/decorators/public.decorator';
import { sha256Hex, timingSafeEqualHex } from '../../common/utils/crypto.util';
import { AuditService } from '../audit/audit.service';
import { InvestmentsService } from './investments.service';

@ApiExcludeController()
@Public()
@SkipThrottle()
@Controller('internal/schedules')
export class SchedulesController {
  private readonly logger = new Logger(SchedulesController.name);

  constructor(
    private readonly investments: InvestmentsService,
    private readonly audit: AuditService,
    private readonly config: ConfigService,
  ) {}

  @Post('hourly')
  async runHourly(@Headers('authorization') authHeader?: string) {
    this.assertCronAuthorized(authHeader);

    const settlements = await this.investments.settleDueInvestments();
    const recurringPlans = await this.investments.processRecurringPlans();
    const result = {
      settledCount: settlements.settledCount,
      executedPlansCount: recurringPlans.executedCount,
      skippedPlansCount: recurringPlans.skippedCount,
    };

    await this.audit.log({
      actorId: null,
      actorEmail: 'vercel-scheduler@system.local',
      action: 'SYSTEM.SCHEDULE_HOURLY_EXECUTED',
      module: 'investments',
      metadata: result,
    });

    this.logger.log(`Hourly schedule completed: ${JSON.stringify(result)}`);
    return result;
  }

  @Post('daily')
  async runDaily(@Headers('authorization') authHeader?: string) {
    this.assertCronAuthorized(authHeader);

    const snapshots = await this.investments.captureDailySnapshots();
    await this.audit.log({
      actorId: null,
      actorEmail: 'vercel-scheduler@system.local',
      action: 'SYSTEM.SCHEDULE_DAILY_EXECUTED',
      module: 'investments',
      metadata: snapshots,
    });

    this.logger.log(`Daily schedule completed: ${JSON.stringify(snapshots)}`);
    return snapshots;
  }

  private assertCronAuthorized(authHeader?: string): void {
    const cronSecret = this.config.get<string>('CRON_SECRET');
    if (!cronSecret || !authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Invalid schedule authorization');
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token || !timingSafeEqualHex(sha256Hex(token), sha256Hex(cronSecret))) {
      throw new UnauthorizedException('Invalid schedule authorization');
    }
  }
}

