import { Global, Module } from '@nestjs/common';
import { InvestmentsController } from './investments.controller';
import { InvestmentsService } from './investments.service';
import { SchedulesController } from './schedules.controller';

@Global()
@Module({
  controllers: [InvestmentsController, SchedulesController],
  providers: [InvestmentsService],
  exports: [InvestmentsService],
})
export class InvestmentsModule { }
