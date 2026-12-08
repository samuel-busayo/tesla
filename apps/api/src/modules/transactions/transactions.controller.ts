import { Controller, Get, Param, ParseUUIDPipe, Query, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { AuthUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { TransactionsService } from './transactions.service';

@ApiTags('transactions')
@ApiBearerAuth()
@Controller('transactions')
export class TransactionsController {
  constructor(private readonly transactionsService: TransactionsService) {}

  @Get()
  @ApiOperation({ summary: 'List paginated and filterable investor transactions' })
  list(
    @CurrentUser() user: AuthUser,
    @Query('type') type?: string,
    @Query('currency') currency?: string,
    @Query('status') status?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('search') search?: string,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    return this.transactionsService.listUserTransactions(user.sub, {
      type,
      currency,
      status,
      from,
      to,
      search,
      page: Number(page) || 1,
      limit: Number(limit) || 20,
    });
  }

  @Get('export')
  @ApiOperation({ summary: 'Export investor statement as CSV or PDF' })
  async export(
    @CurrentUser() user: AuthUser,
    @Res() res: Response,
    @Query('format') format = 'csv',
    @Query('currency') currency?: string,
    @Query('type') type?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    if (format === 'pdf') {
      const pdf = await this.transactionsService.exportPdf(user.sub, { currency, type, from, to });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename="tesla-invest-statement.pdf"');
      res.send(pdf);
      return;
    }

    const csv = await this.transactionsService.exportCsv(user.sub, { currency, type, from, to });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="tesla-invest-transactions.csv"');
    res.send(csv);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get transaction detail and double-entry breakdown' })
  getOne(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.transactionsService.getTransactionDetail(user.sub, id);
  }
}

