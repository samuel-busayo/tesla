import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuditService } from '../audit/audit.service';
import { InvestmentsService } from './investments.service';
import { SchedulesController } from './schedules.controller';

describe('SchedulesController', () => {
  const secret = 'cron-secret-token-at-least-16-chars';

  const mockInvestments = {
    settleDueInvestments: jest.fn(),
    processRecurringPlans: jest.fn(),
    captureDailySnapshots: jest.fn(),
  } as unknown as InvestmentsService;

  const mockAudit = {
    log: jest.fn(),
  } as unknown as AuditService;

  const buildController = (configuredSecret?: string) =>
    new SchedulesController(mockInvestments, mockAudit, {
      get: jest.fn(() => configuredSecret),
    } as unknown as ConfigService);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('rejects requests without valid Bearer CRON_SECRET', async () => {
    const controller = buildController(secret);

    await expect(controller.runHourly(undefined)).rejects.toThrow(UnauthorizedException);
    await expect(controller.runHourly('Bearer wrong-secret')).rejects.toThrow(UnauthorizedException);
    await expect(controller.runDaily(`Token ${secret}`)).rejects.toThrow(UnauthorizedException);
    await expect(buildController(undefined).runHourly(`Bearer ${secret}`)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('runs hourly settlements and recurring DCA plans when authorized', async () => {
    (mockInvestments.settleDueInvestments as jest.Mock).mockResolvedValue({ settledCount: 2 });
    (mockInvestments.processRecurringPlans as jest.Mock).mockResolvedValue({
      executedCount: 1,
      skippedCount: 0,
    });

    const controller = buildController(secret);
    const result = await controller.runHourly(`Bearer ${secret}`);

    expect(result).toEqual({
      settledCount: 2,
      executedPlansCount: 1,
      skippedPlansCount: 0,
    });
    expect(mockAudit.log).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'SYSTEM.SCHEDULE_HOURLY_EXECUTED',
        module: 'investments',
      }),
    );
  });

  it('runs daily portfolio snapshots when authorized', async () => {
    (mockInvestments.captureDailySnapshots as jest.Mock).mockResolvedValue({ snapshotCount: 5 });

    const controller = buildController(secret);
    const result = await controller.runDaily(`Bearer ${secret}`);

    expect(result).toEqual({ snapshotCount: 5 });
    expect(mockAudit.log).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'SYSTEM.SCHEDULE_DAILY_EXECUTED',
        module: 'investments',
      }),
    );
  });
});

