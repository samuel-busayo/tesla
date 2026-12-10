import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { InvestmentProductsService } from './investment-products.service';

@ApiTags('investments')
@Public()
@Controller('investments/products')
export class InvestmentProductsController {
  constructor(private readonly productsService: InvestmentProductsService) {}

  @Get()
  @ApiOperation({ summary: 'List public curated investment funds' })
  list(
    @Query('currency') currency?: string,
    @Query('category') category?: string,
    @Query('riskLevel') riskLevel?: string,
    @Query('search') search?: string,
  ) {
    return this.productsService.listPublic({ currency, category, riskLevel, search });
  }

  @Get('starter-plans')
  @ApiOperation({ summary: 'List structured Elite and Diamond starter tiers & welcome reward schedule' })
  listStarterPlans() {
    return this.productsService.listStarterPlans();
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Get curated investment fund details and terms by slug' })
  getBySlug(@Param('slug') slug: string) {
    return this.productsService.getPublicBySlug(slug);
  }
}

