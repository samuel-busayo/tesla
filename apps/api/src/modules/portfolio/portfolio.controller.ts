import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { PortfolioService } from './portfolio.service';

@ApiTags('portfolio')
@ApiBearerAuth()
@Controller('portfolio')
export class PortfolioController {
  constructor(private readonly portfolioService: PortfolioService) {}

  @Get()
  @ApiOperation({ summary: 'Get consolidated multi-currency portfolio summary' })
  getSummary(@CurrentUser() user: AuthUser) {
    return this.portfolioService.getSummary(user.sub);
  }

  @Get('performance')
  @ApiOperation({ summary: 'Get portfolio historical performance data points' })
  getPerformance(@CurrentUser() user: AuthUser, @Query('range') range = '30D') {
    return this.portfolioService.getPerformance(user.sub, range);
  }

  @Get('allocations')
  @ApiOperation({ summary: 'Get active portfolio allocations by fund category' })
  getAllocations(@CurrentUser() user: AuthUser) {
    return this.portfolioService.getAllocations(user.sub);
  }
}

