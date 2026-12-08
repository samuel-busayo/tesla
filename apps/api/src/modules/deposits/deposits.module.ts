import { Global, Module } from '@nestjs/common';
import { DepositsController, WebhooksController } from './deposits.controller';
import { DepositsService } from './deposits.service';
import { PaystackPaymentProvider, SandboxPaymentProvider } from './providers/payment.providers';

@Global()
@Module({
  controllers: [DepositsController, WebhooksController],
  providers: [DepositsService, SandboxPaymentProvider, PaystackPaymentProvider],
  exports: [DepositsService],
})
export class DepositsModule {}
