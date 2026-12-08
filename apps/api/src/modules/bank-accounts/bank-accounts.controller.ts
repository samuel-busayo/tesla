import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { AuthUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { BankAccountsService } from './bank-accounts.service';
import { CreateBankAccountDto } from './dto/create-bank-account.dto';

@ApiTags('bank-accounts')
@ApiBearerAuth()
@Controller('bank-accounts')
export class BankAccountsController {
  constructor(private readonly bankAccountsService: BankAccountsService) {}

  @Get()
  @ApiOperation({ summary: 'List active payout bank accounts' })
  list(@CurrentUser() user: AuthUser) {
    return this.bankAccountsService.list(user.sub);
  }

  @Post()
  @ApiOperation({ summary: 'Add a new payout bank account' })
  add(@CurrentUser() user: AuthUser, @Body() dto: CreateBankAccountDto, @Req() req: Request) {
    return this.bankAccountsService.add(user.sub, dto, req.ip);
  }

  @Post(':id/verify')
  @ApiOperation({ summary: 'Verify payout bank account ownership' })
  verify(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: Request,
  ) {
    return this.bankAccountsService.verify(user.sub, id, req.ip);
  }

  @Put(':id/primary')
  @ApiOperation({ summary: 'Set bank account as primary for its currency' })
  setPrimary(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.bankAccountsService.setPrimary(user.sub, id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Deactivate a payout bank account' })
  remove(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: Request,
  ) {
    return this.bankAccountsService.remove(user.sub, id, req.ip);
  }
}

