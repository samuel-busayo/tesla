import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { AuthUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequireKyc } from '../../common/decorators/roles.decorator';
import { KycGuard } from '../../common/guards/kyc.guard';
import {
  CreateInvestmentDto,
  CreateRecurringPlanDto,
  ToggleAutoReinvestDto,
  UpdateRecurringPlanDto,
} from './dto/investment.dto';
import { InvestmentsService } from './investments.service';

@ApiTags('investments')
@ApiBearerAuth()
@Controller('investments')
export class InvestmentsController {
  constructor(private readonly investmentsService: InvestmentsService) {}

  @Get('recurring')
  @ApiOperation({ summary: 'List recurring DCA auto-invest plans' })
  listRecurring(@CurrentUser() user: AuthUser) {
    return this.investmentsService.listRecurringPlans(user.sub);
  }

  @UseGuards(KycGuard)
  @RequireKyc()
  @Post('recurring')
  @ApiOperation({ summary: 'Create a recurring DCA auto-invest plan' })
  createRecurring(@CurrentUser() user: AuthUser, @Body() dto: CreateRecurringPlanDto) {
    return this.investmentsService.createRecurringPlan(user.sub, dto);
  }

  @Patch('recurring/:id')
  @ApiOperation({ summary: 'Pause, resume, or cancel a recurring DCA plan' })
  updateRecurring(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateRecurringPlanDto,
  ) {
    return this.investmentsService.updateRecurringPlan(user.sub, id, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List authenticated user investments' })
  list(
    @CurrentUser() user: AuthUser,
    @Query('status') status?: string,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    return this.investmentsService.listForUser(
      user.sub,
      status,
      Number(page) || 1,
      Number(limit) || 20,
    );
  }

  @UseGuards(KycGuard)
  @RequireKyc()
  @Post()
  @ApiOperation({ summary: 'Subscribe to a curated investment fund (requires approved KYC)' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateInvestmentDto, @Req() req: Request) {
    return this.investmentsService.create(user.sub, dto, req.ip);
  }

  @Get('starter-reward-status')
  @ApiOperation({ summary: 'Check investor eligibility and claim status for starter welcome bonus' })
  getStarterRewardStatus(@CurrentUser() user: AuthUser) {
    return this.investmentsService.getStarterRewardStatus(user.sub);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get investment details, returns, and event history' })
  getOne(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.investmentsService.getForUser(user.sub, id);
  }

  @Patch(':id/auto-reinvest')
  @ApiOperation({ summary: 'Enable or disable auto-rollover at maturity' })
  toggleAutoReinvest(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ToggleAutoReinvestDto,
  ) {
    return this.investmentsService.toggleAutoReinvest(user.sub, id, dto.autoReinvest);
  }

  @Post(':id/early-exit')
  @ApiOperation({ summary: 'Redeem eligible investment early with configured penalty' })
  earlyExit(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: Request,
  ) {
    return this.investmentsService.earlyExit(user.sub, id, req.ip);
  }
}

