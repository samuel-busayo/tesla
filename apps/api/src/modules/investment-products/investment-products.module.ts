import { Global, Module } from '@nestjs/common';
import { InvestmentProductsController } from './investment-products.controller';
import { InvestmentProductsService } from './investment-products.service';

@Global()
@Module({
  controllers: [InvestmentProductsController],
  providers: [InvestmentProductsService],
  exports: [InvestmentProductsService],
})
export class InvestmentProductsModule {}
