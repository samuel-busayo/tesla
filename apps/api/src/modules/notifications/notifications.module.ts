import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';
import { EMAIL_PROVIDER } from './providers/email-provider.interface';
import { ConsoleEmailProvider, SendGridEmailProvider } from './providers/email.providers';

@Global()
@Module({
  controllers: [NotificationsController],
  providers: [
    ConsoleEmailProvider,
    SendGridEmailProvider,
    {
      provide: EMAIL_PROVIDER,
      inject: [ConfigService, ConsoleEmailProvider, SendGridEmailProvider],
      useFactory: (
        config: ConfigService,
        consoleProvider: ConsoleEmailProvider,
        sendGridProvider: SendGridEmailProvider,
      ) => {
        const provider = config.get<string>('EMAIL_PROVIDER', 'console');
        return provider === 'sendgrid' ? sendGridProvider : consoleProvider;
      },
    },
    NotificationsService,
  ],
  exports: [NotificationsService, EMAIL_PROVIDER, ConsoleEmailProvider],
})
export class NotificationsModule {}
