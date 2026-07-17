import { Controller, Post, Body,UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginUserDto } from './dto/login-user.dto';
import { registerUserDto } from './dto/register-user.dto';
import { AuthGuard } from '@nestjs/passport';
import { Usuario } from '../usuario/entities/usuario.entity';
import { GetUser } from './decorator/get-user.decorator';
import { TwoFactorCodeDto } from './dto/2faCode.dto';
import { Verified2FAGuard } from './Guards/verified-2fa.guard';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  register(@Body() registerUserDto: registerUserDto) {
    return this.authService.register(registerUserDto);
  }

  @Post('login')
  login(@Body() loginUserDto: LoginUserDto) {
    return this.authService.login(loginUserDto);
  }

  @Post('2fa/generate')
  @UseGuards(AuthGuard())
  generate2FA(@GetUser() usuario: Usuario) {
    return this.authService.generate2FA(usuario);
  }

  @Post('2fa/turn-on')
  @UseGuards(AuthGuard())
  turnOn2FA(@Body() twoFactorCodeDto: TwoFactorCodeDto, @GetUser() usuario: Usuario) {
    return this.authService.turnOn2FA(usuario, twoFactorCodeDto);
  }

  @Post('2fa/authenticate')
  @UseGuards(AuthGuard())
  authenticate2FA(@Body() twoFactorCodeDto: TwoFactorCodeDto, @GetUser() usuario: Usuario) {
    return this.authService.authenticate2FA(usuario, twoFactorCodeDto);
  }

  @Post('logout')
  @UseGuards(AuthGuard(),Verified2FAGuard)
  logout(@GetUser() usuario: Usuario) {
    return this.authService.logout(usuario);
  }

}
