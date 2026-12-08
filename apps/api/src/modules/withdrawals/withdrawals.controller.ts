import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { AuthUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequireKyc } from '../../common/decorators/roles.decorator';
import { KycGuard } from '../../common/guards/kyc.guard';
import { CreateWithdrawalDto } from './dto/create-withdrawal.dto';
import { WithdrawalsService } from './withdrawals.service';

@ApiTags('withdrawals')
@ApiBearerAuth()
@Controller('withdrawals')
export class WithdrawalsController {
  constructor(private readonly withdrawalsService: WithdrawalsService) {}

  @UseGuards(KycGuard)
  @RequireKyc()
  @Post()
  @ApiOperation({ summary: 'Request withdrawal (requires approved KYC and verified bank account)' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateWithdrawalDto, @Req() req: Request) {
    return this.withdrawalsService.requestWithdrawal(user.sub, dto, req.ip);
  }

  @Get()
  @ApiOperation({ summary: 'List user withdrawal history' })
  list(
    @CurrentUser() user: AuthUser,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    return this.withdrawalsService.listForUser(user.sub, Number(page) || 1, Number(limit) || 20);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get withdrawal detail' })
  getOne(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.withdrawalsService.getForUser(user.sub, id);
  }
}

