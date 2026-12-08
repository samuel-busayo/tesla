import { Global, Module } from '@nestjs/common';
import { KycController } from './kyc.controller';
import { KycService } from './kyc.service';
import { StorageService } from './storage.service';

@Global()
@Module({
  controllers: [KycController],
  providers: [KycService, StorageService],
  exports: [KycService, StorageService],
})
export class KycModule {}
