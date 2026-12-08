import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Put, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { AuthUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { UsersService } from './users.service';
import { ChangePasswordDto, UpdateProfileDto, UpdateSuitabilityDto } from './dto/users.dto';

@ApiTags('users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get authenticated user profile and security status' })
  getMe(@CurrentUser() user: AuthUser) {
    return this.usersService.getMe(user.sub);
  }

  @Put('me')
  @ApiOperation({ summary: 'Update profile, currency preference, tax residency, or beneficiary' })
  updateMe(@CurrentUser() user: AuthUser, @Body() dto: UpdateProfileDto, @Req() req: Request) {
    return this.usersService.updateMe(user.sub, dto, req.ip);
  }

  @Put('me/suitability')
  @ApiOperation({ summary: 'Submit investor risk tolerance & suitability profile' })
  updateSuitability(
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateSuitabilityDto,
    @Req() req: Request,
  ) {
    return this.usersService.updateSuitability(user.sub, dto, req.ip);
  }

  @Put('me/password')
  @ApiOperation({ summary: 'Change password (triggers 24h withdrawal cooldown)' })
  changePassword(@CurrentUser() user: AuthUser, @Body() dto: ChangePasswordDto, @Req() req: Request) {
    return this.usersService.changePassword(user.sub, user.sessionId, dto, req.ip);
  }

  @Get('me/sessions')
  @ApiOperation({ summary: 'List active authenticated sessions & devices' })
  listSessions(@CurrentUser() user: AuthUser) {
    return this.usersService.listSessions(user.sub, user.sessionId);
  }

  @Delete('me/sessions/:id')
  @ApiOperation({ summary: 'Revoke an active session' })
  revokeSession(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: Request,
  ) {
    return this.usersService.revokeSession(user.sub, id, req.ip);
  }
}

