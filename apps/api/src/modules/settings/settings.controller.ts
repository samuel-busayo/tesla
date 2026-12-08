import { Body, Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Public } from '../../common/decorators/public.decorator';
import { PrismaService } from '../../database/prisma.service';
import { CreateContactInquiryDto } from './dto/contact.dto';

@ApiTags('settings')
@Public()
@Controller()
export class SettingsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('settings/public')
  @ApiOperation({ summary: 'Get public platform configuration settings' })
  async getPublicSettings() {
    const rows = await this.prisma.platformSetting.findMany({
      where: { isPublic: true },
      orderBy: { key: 'asc' },
    });
    const map: Record<string, unknown> = {};
    for (const r of rows) {
      map[r.key] = r.value;
    }
    return map;
  }

  @Throttle({ default: { limit: 5, ttl: 3600_000 } })
  @Post('contact')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Submit a public or investor relations inquiry' })
  async submitContact(@Body() dto: CreateContactInquiryDto) {
    const saved = await this.prisma.contactInquiry.create({
      data: {
        name: dto.name.trim(),
        email: dto.email.trim().toLowerCase(),
        phone: dto.phone?.trim() || null,
        topic: dto.topic.trim(),
        message: dto.message.trim(),
      },
    });
    return {
      id: saved.id,
      status: saved.status,
      message: 'Your inquiry has been logged. An advisor will respond shortly.',
    };
  }
}

