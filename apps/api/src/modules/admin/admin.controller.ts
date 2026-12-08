import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { AuthUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { RequireRoles } from '../../common/decorators/roles.decorator';
import { AdminService } from './admin.service';
import {
  ApproveKycDto,
  AssignRoleDto,
  RejectKycDto,
  RejectWithdrawalDto,
  UpdateFxRateDto,
  UpdateProductStatusDto,
  UpdateSettingDto,
  UpdateUserStatusDto,
  UpsertNewsDto,
} from './dto/admin.dto';
import { UpsertProductDto } from '../investment-products/dto/upsert-product.dto';
import { InvestmentProductsService } from '../investment-products/investment-products.service';
import { WithdrawalsService } from '../withdrawals/withdrawals.service';
import { LedgerService } from '../ledger/ledger.service';
import { ReportsService } from '../reports/reports.service';

@ApiTags('admin')
@ApiBearerAuth()
@RequireRoles('SUPER_ADMIN', 'ADMIN', 'COMPLIANCE', 'SUPPORT')
@Controller('admin')
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
    private readonly productsService: InvestmentProductsService,
    private readonly withdrawalsService: WithdrawalsService,
    private readonly ledgerService: LedgerService,
    private readonly reportsService: ReportsService,
  ) {}

  @Get('overview')
  @ApiOperation({ summary: 'Admin executive overview & live AUM KPIs' })
  getOverview() {
    return this.adminService.getOverview();
  }

  // ─── Users ──────────────────────────────────────────────
  @RequirePermissions('users:read')
  @Get('users')
  listUsers(
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    return this.adminService.listUsers(search, status, Number(page) || 1, Number(limit) || 20);
  }

  @RequirePermissions('users:read')
  @Get('users/:id')
  getUser(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.getUserDetail(id);
  }

  @RequirePermissions('users:manage')
  @Put('users/:id/status')
  updateUserStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUserStatusDto,
    @CurrentUser() admin: AuthUser,
    @Req() req: Request,
  ) {
    return this.adminService.updateUserStatus(id, dto.status, dto.reason, admin.sub, admin.email, req.ip);
  }

  @RequirePermissions('users:manage')
  @Post('users/:id/roles')
  assignRole(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AssignRoleDto,
    @CurrentUser() admin: AuthUser,
  ) {
    return this.adminService.assignRole(id, dto.roleName, admin.sub, admin.email);
  }

  @RequirePermissions('users:manage')
  @Post('users/:id/force-logout')
  forceLogout(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() admin: AuthUser) {
    return this.adminService.forceLogoutUser(id, admin.sub, admin.email);
  }

  // ─── KYC ────────────────────────────────────────────────
  @RequirePermissions('kyc:review')
  @Get('kyc')
  listKyc(
    @Query('status') status?: string,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    return this.adminService.listKyc(status, Number(page) || 1, Number(limit) || 20);
  }

  @RequirePermissions('kyc:review')
  @Get('kyc/:id')
  getKyc(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.getKycDetail(id);
  }

  @RequirePermissions('kyc:review')
  @Post('kyc/:id/approve')
  approveKyc(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ApproveKycDto,
    @CurrentUser() admin: AuthUser,
    @Req() req: Request,
  ) {
    return this.adminService.approveKyc(id, dto.tier, admin.sub, admin.email, req.ip);
  }

  @RequirePermissions('kyc:review')
  @Post('kyc/:id/reject')
  rejectKyc(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RejectKycDto,
    @CurrentUser() admin: AuthUser,
    @Req() req: Request,
  ) {
    return this.adminService.rejectKyc(id, dto.reason, admin.sub, admin.email, req.ip);
  }

  // ─── Curated Funds (Products) ───────────────────────────
  @RequirePermissions('products:manage')
  @Get('products')
  listProducts() {
    return this.adminService.getProductsAdmin();
  }

  @RequirePermissions('products:manage')
  @Post('products')
  createProduct(@Body() dto: UpsertProductDto, @CurrentUser() admin: AuthUser) {
    return this.productsService.createAdmin(dto, admin.sub);
  }

  @RequirePermissions('products:manage')
  @Put('products/:id')
  updateProduct(@Param('id', ParseUUIDPipe) id: string, @Body() dto: Partial<UpsertProductDto>) {
    return this.productsService.updateAdmin(id, dto);
  }

  @RequirePermissions('products:manage')
  @Put('products/:id/status')
  updateProductStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateProductStatusDto,
  ) {
    return this.productsService.updateAdmin(id, {
      status: dto.status,
      ...(dto.isPublic !== undefined ? { isPublic: dto.isPublic } : {}),
    });
  }

  // ─── Deposits & Withdrawals ─────────────────────────────
  @RequirePermissions('deposits:read')
  @Get('deposits')
  listDeposits(
    @Query('status') status?: string,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    return this.adminService.listDeposits(status, Number(page) || 1, Number(limit) || 20);
  }

  @RequirePermissions('deposits:confirm')
  @Post('deposits/:id/confirm')
  manualConfirmDeposit(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() admin: AuthUser,
    @Req() req: Request,
  ) {
    return this.adminService.manualConfirmDeposit(id, admin.sub, req.ip);
  }

  @RequirePermissions('withdrawals:read')
  @Get('withdrawals')
  listWithdrawals(
    @Query('status') status?: string,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    return this.adminService.listWithdrawals(status, Number(page) || 1, Number(limit) || 20);
  }

  @RequirePermissions('withdrawals:approve')
  @Post('withdrawals/:id/approve')
  approveWithdrawal(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() admin: AuthUser,
    @Req() req: Request,
  ) {
    return this.withdrawalsService.approveWithdrawal(id, admin.sub, admin.email, req.ip);
  }

  @RequirePermissions('withdrawals:approve')
  @Post('withdrawals/:id/reject')
  rejectWithdrawal(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RejectWithdrawalDto,
    @CurrentUser() admin: AuthUser,
    @Req() req: Request,
  ) {
    return this.withdrawalsService.rejectWithdrawal(id, dto.reason, admin.sub, admin.email, req.ip);
  }

  // ─── Ledger & Reconciliation ────────────────────────────
  @RequirePermissions('ledger:read')
  @Get('ledger/accounts')
  listLedgerAccounts(@Query('currency') currency?: string) {
    return this.adminService.listLedgerAccounts(currency);
  }

  @RequirePermissions('ledger:read')
  @Get('ledger/transactions')
  listLedgerTransactions(
    @Query('currency') currency?: string,
    @Query('page') page = '1',
    @Query('limit') limit = '25',
  ) {
    return this.adminService.listLedgerTransactions(currency, Number(page) || 1, Number(limit) || 25);
  }

  @RequirePermissions('ledger:reconcile')
  @Post('ledger/reconcile')
  reconcileLedger() {
    return this.ledgerService.verifyLedgerBalance();
  }

  // ─── Reports ────────────────────────────────────────────
  @RequirePermissions('reports:read')
  @Get('reports/transactions')
  reportTransactions() {
    return this.reportsService.getTransactionsReport();
  }

  @RequirePermissions('reports:read')
  @Get('reports/deposits')
  reportDeposits() {
    return this.reportsService.getDepositsReport();
  }

  @RequirePermissions('reports:read')
  @Get('reports/withdrawals')
  reportWithdrawals() {
    return this.reportsService.getWithdrawalsReport();
  }

  @RequirePermissions('reports:read')
  @Get('reports/investments')
  reportInvestments() {
    return this.reportsService.getInvestmentsReport();
  }

  @RequirePermissions('reports:read')
  @Get('reports/users')
  reportUsers() {
    return this.reportsService.getUsersReport();
  }

  @RequirePermissions('reports:read')
  @Get('reports/revenue')
  reportRevenue() {
    return this.reportsService.getRevenueReport();
  }

  // ─── Audit, News, FX & Settings ─────────────────────────
  @RequirePermissions('audit:read')
  @Get('audit-logs')
  listAuditLogs(
    @Query('module') module?: string,
    @Query('action') action?: string,
    @Query('page') page = '1',
    @Query('limit') limit = '30',
  ) {
    return this.adminService.listAuditLogs(module, action, Number(page) || 1, Number(limit) || 30);
  }

  @RequirePermissions('settings:manage')
  @Get('settings')
  listSettings() {
    return this.adminService.listSettings();
  }

  @RequirePermissions('settings:manage')
  @Put('settings/:key')
  updateSetting(
    @Param('key') key: string,
    @Body() dto: UpdateSettingDto,
    @CurrentUser() admin: AuthUser,
  ) {
    return this.adminService.updateSetting(key, dto.value, admin.sub, admin.email);
  }

  @RequirePermissions('settings:manage')
  @Get('fx-rates')
  listFxRates() {
    return this.adminService.listFxRatesAdmin();
  }

  @RequirePermissions('settings:manage')
  @Put('fx-rates')
  upsertFxRate(@Body() dto: UpdateFxRateDto, @CurrentUser() admin: AuthUser) {
    return this.adminService.upsertFxRate(dto, admin.sub, admin.email);
  }

  @RequirePermissions('news:manage')
  @Get('news')
  listNews() {
    return this.adminService.listAllNews();
  }

  @RequirePermissions('news:manage')
  @Post('news')
  upsertNews(@Body() dto: UpsertNewsDto, @CurrentUser() admin: AuthUser) {
    return this.adminService.upsertNews(dto, admin.sub);
  }

  @RequirePermissions('users:read')
  @Get('inquiries')
  listInquiries(@Query('page') page = '1', @Query('limit') limit = '20') {
    return this.adminService.listInquiries(Number(page) || 1, Number(limit) || 20);
  }

  @RequirePermissions('products:manage')
  @Post('jobs/run-maturities')
  runMaturities(@CurrentUser() admin: AuthUser) {
    return this.adminService.runScheduledMaturities(admin.sub, admin.email);
  }
}

