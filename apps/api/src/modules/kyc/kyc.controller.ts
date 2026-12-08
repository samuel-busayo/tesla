import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { AuthUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { SubmitKycDto } from './dto/submit-kyc.dto';
import { KycService } from './kyc.service';

@ApiTags('kyc')
@Controller('kyc')
export class KycController {
  constructor(private readonly kycService: KycService) {}

  @ApiBearerAuth()
  @Get('status')
  @ApiOperation({ summary: 'Get current user KYC profile, tier, and documents' })
  getStatus(@CurrentUser() user: AuthUser) {
    return this.kycService.getStatus(user.sub);
  }

  @ApiBearerAuth()
  @Post('documents')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 10 * 1024 * 1024 } }))
  @ApiOperation({ summary: 'Upload private KYC verification document (JPEG/PNG/PDF)' })
  uploadDocument(
    @CurrentUser() user: AuthUser,
    @Body('type') type: string,
    @UploadedFile() file: Express.Multer.File,
    @Req() req: Request,
  ) {
    return this.kycService.uploadDocument(user.sub, type || 'NATIONAL_ID', file, req.ip);
  }

  @ApiBearerAuth()
  @Post('submit')
  @ApiOperation({ summary: 'Submit KYC profile for compliance approval' })
  submit(@CurrentUser() user: AuthUser, @Body() dto: SubmitKycDto, @Req() req: Request) {
    return this.kycService.submit(user.sub, dto, req.ip);
  }

  @Public()
  @Get('documents/:id/download')
  @ApiOperation({ summary: 'Download KYC document via time-limited signed URL' })
  async downloadSigned(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('expires') expires: string,
    @Query('sig') sig: string,
    @Res() res: Response,
  ) {
    const { buffer, mimeType } = await this.kycService.getSignedDocumentBuffer(id, expires, sig);
    res.setHeader('Content-Type', mimeType);
    res.setHeader('Cache-Control', 'private, no-store');
    res.send(buffer);
  }
}

