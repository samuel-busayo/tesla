import { Body, Controller, Get, Post, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { AuthUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { WalletService } from './wallets.service';
import { ConvertCurrencyDto } from './dto/convert-currency.dto';

@ApiTags('wallet')
@ApiBearerAuth()
@Controller('wallet')
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  @Get()
  @ApiOperation({ summary: 'Get multi-currency wallet balances & consolidated USD summary' })
  getOverview(@CurrentUser() user: AuthUser) {
    return this.walletService.getWalletOverview(user.sub);
  }

  @Get('ledger')
  @ApiOperation({ summary: 'Get paginated double-entry ledger statement for current user' })
  getLedger(
    @CurrentUser() user: AuthUser,
    @Query('currency') currency?: string,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    return this.walletService.getUserLedgerEntries(
      user.sub,
      currency,
      Number(page) || 1,
      Number(limit) || 20,
    );
  }

  @Public()
  @Get('fx-rates')
  @ApiOperation({ summary: 'List active multi-currency exchange rates' })
  getFxRates() {
    return this.walletService.listFxRates();
  }

  @Post('convert')
  @ApiOperation({ summary: 'Convert funds between multi-currency wallets atomically' })
  convert(@CurrentUser() user: AuthUser, @Body() dto: ConvertCurrencyDto, @Req() req: Request) {
    return this.walletService.convertCurrency(user.sub, dto, req.ip);
  }
}

