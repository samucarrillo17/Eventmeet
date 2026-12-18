import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiExtraModels,
  ApiOkResponse,
  ApiTags,
  getSchemaPath,
} from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { LoginUserDto } from './dto/login-user.dto';
import { RegisterUserDto } from './dto/register-user.dto';
import { AuthGuard } from '@nestjs/passport';
import { Usuario } from '../usuario/entities/usuario.entity';
import { GetUser } from './decorator/get-user.decorator';
import { TwoFactorCodeDto } from './dto/2faCode.dto';
import { Verified2FAGuard } from './Guards/verified-2fa.guard';
import { UsuarioAutenticadoDto } from './dto/usuario-autenticado.dto';
import { LoginRequiere2FADto } from './dto/login-requiere-2fa.dto';
import { Generar2FADto } from './dto/generar-2fa.dto';
import { Autenticar2FADto } from './dto/autenticar-2fa.dto';
import { MensajeDto } from './dto/mensaje.dto';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @ApiOkResponse({ type: UsuarioAutenticadoDto })
  register(
    @Body() registerUserDto: RegisterUserDto,
  ): Promise<UsuarioAutenticadoDto> {
    return this.authService.register(registerUserDto);
  }

  /** Devuelve el usuario con token o, si tiene 2FA activo, el aviso para verificarlo. */
  @Post('login')
  @ApiExtraModels(UsuarioAutenticadoDto, LoginRequiere2FADto)
  @ApiOkResponse({
    schema: {
      oneOf: [
        { $ref: getSchemaPath(UsuarioAutenticadoDto) },
        { $ref: getSchemaPath(LoginRequiere2FADto) },
      ],
    },
  })
  login(
    @Body() loginUserDto: LoginUserDto,
  ): Promise<UsuarioAutenticadoDto | LoginRequiere2FADto> {
    return this.authService.login(loginUserDto);
  }

  @Post('2fa/generate')
  @UseGuards(AuthGuard())
  @ApiBearerAuth()
  @ApiOkResponse({ type: Generar2FADto })
  generate2FA(@GetUser() usuario: Usuario): Promise<Generar2FADto> {
    return this.authService.generate2FA(usuario);
  }

  @Post('2fa/turn-on')
  @UseGuards(AuthGuard())
  @ApiBearerAuth()
  @ApiOkResponse({ type: MensajeDto })
  turnOn2FA(
    @Body() twoFactorCodeDto: TwoFactorCodeDto,
    @GetUser() usuario: Usuario,
  ): Promise<MensajeDto> {
    return this.authService.turnOn2FA(usuario, twoFactorCodeDto);
  }

  @Post('2fa/authenticate')
  @UseGuards(AuthGuard())
  @ApiBearerAuth()
  @ApiOkResponse({ type: Autenticar2FADto })
  authenticate2FA(
    @Body() twoFactorCodeDto: TwoFactorCodeDto,
    @GetUser() usuario: Usuario,
  ): Promise<Autenticar2FADto> {
    return this.authService.authenticate2FA(usuario, twoFactorCodeDto);
  }

  @Post('logout')
  @UseGuards(AuthGuard(), Verified2FAGuard)
  @ApiBearerAuth()
  @ApiOkResponse({ type: MensajeDto })
  logout(@GetUser() usuario: Usuario): Promise<MensajeDto> {
    return this.authService.logout(usuario);
  }
}
