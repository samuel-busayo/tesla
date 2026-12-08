import { Global, Module } from '@nestjs/common';
import { WalletController } from './wallets.controller';
import { WalletService } from './wallets.service';

@Global()
@Module({
  controllers: [WalletController],
  providers: [WalletService],
  exports: [WalletService],
})
export class WalletModule {}
