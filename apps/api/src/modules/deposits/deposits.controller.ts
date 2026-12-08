import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  RawBodyRequest,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Request } from 'express';
import { AuthUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { InitializeDepositDto } from './dto/initialize-deposit.dto';
import { DepositsService } from './deposits.service';

@ApiTags('deposits')
@ApiBearerAuth()
@Controller('deposits')
export class DepositsController {
  constructor(private readonly depositsService: DepositsService) {}

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('initialize')
  @ApiOperation({ summary: 'Initialize a wallet deposit transaction' })
  initialize(@CurrentUser() user: AuthUser, @Body() dto: InitializeDepositDto, @Req() req: Request) {
    return this.depositsService.initialize(user.sub, dto, req.ip);
  }

  @Post(':id/confirm-sandbox')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Confirm a SANDBOX deposit in non-production environments' })
  confirmSandbox(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: Request,
  ) {
    return this.depositsService.confirmSandboxDeposit(user.sub, id, req.ip);
  }

  @Get()
  @ApiOperation({ summary: 'List authenticated user deposits' })
  list(
    @CurrentUser() user: AuthUser,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    return this.depositsService.listForUser(user.sub, Number(page) || 1, Number(limit) || 20);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get deposit details' })
  getOne(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.depositsService.getForUser(user.sub, id);
  }
}

@ApiTags('webhooks')
@Public()
@Controller('webhooks')
export class WebhooksController {
  constructor(private readonly depositsService: DepositsService) {}

  @Post('paystack')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Paystack signed webhook handler' })
  async paystackWebhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('x-paystack-signature') signature: string | undefined,
    @Body() body: Record<string, unknown>,
  ) {
    const rawBody = req.rawBody ?? Buffer.from(JSON.stringify(body));
    return this.depositsService.handlePaystackWebhook(rawBody, signature, body);
  }
}

