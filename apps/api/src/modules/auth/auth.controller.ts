import {
  Controller,
  Post,
  Body,
  Req,
  Res,
  HttpCode,
  HttpStatus,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CookieOptions, Request, Response } from 'express';
import { ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import {
  CompleteTwoFactorLoginDto,
  DisableTwoFactorDto,
  EmailOnlyDto,
  ResetPasswordDto,
  TwoFactorCodeDto,
  VerifyEmailDto,
} from './dto/auth-flows.dto';
import { Public } from '../../common/decorators/public.decorator';
import { CurrentUser, AuthUser } from '../../common/decorators/current-user.decorator';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly config: ConfigService,
  ) {}

  private getRefreshCookieOptions(includeMaxAge: boolean): CookieOptions {
    const isProd = this.config.get<string>('NODE_ENV') === 'production';
    const frontendUrl = this.config.get<string>('FRONTEND_URL', 'http://localhost:3000');
    const appUrl = this.config.get<string>('APP_URL', 'http://localhost:4000');

    let isCrossOrigin = false;
    try {
      isCrossOrigin = new URL(frontendUrl).origin !== new URL(appUrl).origin;
    } catch {
      isCrossOrigin = false;
    }

    const sameSite: CookieOptions['sameSite'] = isProd && isCrossOrigin ? 'none' : 'lax';

    return {
      httpOnly: true,
      secure: isProd,
      sameSite,
      path: '/api/v1/auth',
      ...(includeMaxAge ? { maxAge: 7 * 24 * 60 * 60 * 1000 } : {}),
    };
  }

  private setRefreshCookie(res: Response, token: string) {
    res.cookie('refreshToken', token, this.getRefreshCookieOptions(true));
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 3600_000 } })
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Register a new investor account' })
  async register(@Body() dto: RegisterDto, @Req() req: Request) {
    return this.authService.register(dto, req.ip, req.headers['user-agent']);
  }

  @Public()
  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify account email using verification token' })
  async verifyEmail(@Body() dto: VerifyEmailDto, @Req() req: Request) {
    return this.authService.verifyEmail(dto.token, req.ip, req.headers['user-agent']);
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 3600_000 } })
  @Post('resend-verification')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Resend email verification link' })
  async resendVerification(@Body() dto: EmailOnlyDto) {
    return this.authService.resendVerification(dto.email);
  }

  @Public()
  @Throttle({ default: { limit: 15, ttl: 900_000 } })
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Authenticate with email/password and optional 2FA code' })
  async login(
    @Body() dto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.login(dto, req.ip, req.headers['user-agent']);

    if (result.requiresTwoFactor) {
      return result;
    }

    this.setRefreshCookie(res, result.refreshToken);
    return {
      requiresTwoFactor: false,
      accessToken: result.accessToken,
      expiresIn: result.expiresIn,
      user: result.user,
    };
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 900_000 } })
  @Post('login/2fa')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Complete login with 2FA challenge token and TOTP/backup code' })
  async completeTwoFactorLogin(
    @Body() dto: CompleteTwoFactorLoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.completeTwoFactorLogin(
      dto.twoFactorToken,
      dto.code,
      req.ip,
      req.headers['user-agent'],
    );
    this.setRefreshCookie(res, result.refreshToken);
    return {
      requiresTwoFactor: false,
      accessToken: result.accessToken,
      expiresIn: result.expiresIn,
      user: result.user,
    };
  }

  @ApiBearerAuth()
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Logout and revoke current session' })
  async logout(
    @CurrentUser() user: AuthUser,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.authService.logout(user.sessionId, user.jti, user.sub, user.email, req.ip);
    res.clearCookie('refreshToken', this.getRefreshCookieOptions(false));
    return { message: 'Logged out successfully' };
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rotate refresh token cookie and issue new access token' })
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const refreshToken = req.cookies?.refreshToken as string | undefined;
    if (!refreshToken) {
      throw new UnauthorizedException({
        code: 'UNAUTHORIZED',
        message: 'Refresh token cookie is missing',
      });
    }

    const result = await this.authService.refresh(refreshToken);
    this.setRefreshCookie(res, result.refreshToken);

    return {
      accessToken: result.accessToken,
      expiresIn: result.expiresIn,
    };
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 3600_000 } })
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Request password reset email' })
  async forgotPassword(@Body() dto: EmailOnlyDto) {
    return this.authService.forgotPassword(dto.email);
  }

  @Public()
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reset password using reset token' })
  async resetPassword(@Body() dto: ResetPasswordDto, @Req() req: Request) {
    return this.authService.resetPassword(dto.token, dto.newPassword, req.ip);
  }

  @ApiBearerAuth()
  @Post('2fa/setup')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Generate TOTP secret and QR code for 2FA enrollment' })
  async setupTwoFactor(@CurrentUser() user: AuthUser) {
    return this.authService.setupTwoFactor(user.sub);
  }

  @ApiBearerAuth()
  @Post('2fa/verify')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify TOTP code to enable 2FA and generate backup codes' })
  async verifyTwoFactor(
    @CurrentUser() user: AuthUser,
    @Body() dto: TwoFactorCodeDto,
    @Req() req: Request,
  ) {
    return this.authService.verifyAndEnableTwoFactor(user.sub, dto.code, req.ip);
  }

  @ApiBearerAuth()
  @Post('2fa/disable')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Disable TOTP 2FA after verifying password and TOTP code' })
  async disableTwoFactor(
    @CurrentUser() user: AuthUser,
    @Body() dto: DisableTwoFactorDto,
    @Req() req: Request,
  ) {
    return this.authService.disableTwoFactor(user.sub, dto.password, dto.code, req.ip);
  }
}
