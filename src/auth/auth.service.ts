import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { LoginUserDto } from './dto/login-user.dto';
import { JwtService } from '@nestjs/jwt';
import { UsuarioService } from '../usuario/usuario.service';
import { RegisterUserDto } from './dto/register-user.dto';
import * as bcrypt from 'bcrypt';
import { JwtPayload } from './interfaces/jwt.interface';
import { generateSecret, generateURI, verify } from 'otplib';
import { Usuario } from '../usuario/entities/usuario.entity';
import * as qrcode from 'qrcode';
import { TwoFactorCodeDto } from './dto/2faCode.dto';
import { UsuarioAutenticadoDto } from './dto/usuario-autenticado.dto';
import { LoginRequiere2FADto } from './dto/login-requiere-2fa.dto';
import { Generar2FADto } from './dto/generar-2fa.dto';
import { Autenticar2FADto } from './dto/autenticar-2fa.dto';
import { MensajeDto } from './dto/mensaje.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly usuarioService: UsuarioService,
    private readonly jwtService: JwtService,
  ) {}

  async register(registerDto: RegisterUserDto): Promise<UsuarioAutenticadoDto> {
    await this.usuarioService.create(registerDto);

    const nuevoUsuario = await this.usuarioService.findUserByEmail(
      registerDto.email,
      { includeSecrets: true },
    );

    if (!nuevoUsuario) {
      throw new InternalServerErrorException('Error al crear el usuario');
    }

    return this.aUsuarioAutenticado(nuevoUsuario);
  }

  async login(
    loginDto: LoginUserDto,
  ): Promise<UsuarioAutenticadoDto | LoginRequiere2FADto> {
    const { email, password } = loginDto;
    const existingUser = await this.usuarioService.findUserByEmail(email, {
      includeSecrets: true,
      includePassword: true,
    });
    if (!existingUser || !bcrypt.compareSync(password, existingUser.password)) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    if (existingUser.isTwoFactorEnabled) {
      return {
        require2FA: true,
        id: existingUser.id,
        name: existingUser.name,
        email: existingUser.email,
        isActive: existingUser.isActive,
        message: 'Requiere la validacion de 2FA',
        token: this.getJwtToken({
          id: existingUser.id,
          email: existingUser.email,
          tokenVersion: existingUser.tokenVersion,
          require2FA: true,
        }),
      };
    }

    return this.aUsuarioAutenticado(existingUser);
  }

  async generate2FA(usuario: Usuario): Promise<Generar2FADto> {
    const secret = generateSecret();

    await this.usuarioService.update2FASettings(usuario.id, {
      twoFactorSecret: secret,
    });

    const uri = generateURI({
      issuer: 'Eventify',
      label: usuario.email,
      secret,
    });

    // Convertimos la URI de texto en una imagen Base64 (Data URI)
    const qrCode = await qrcode.toDataURL(uri);

    return {
      secret,
      qrCode,
    };
  }

  async turnOn2FA(
    usuario: Usuario,
    twoFactorCodeDto: TwoFactorCodeDto,
  ): Promise<MensajeDto> {
    const user = await this.obtenerUsuarioConSecreto2FA(usuario);

    await this.verificarCodigo2FA(user.twoFactorSecret, twoFactorCodeDto.code);

    // Si es válido, activamos el 2FA oficialmente en la base de datos
    await this.usuarioService.update2FASettings(usuario.id, {
      isTwoFactorEnabled: true,
    });

    return {
      message: 'Autenticación de dos factores (2FA) activada con éxito',
    };
  }

  async turnOff2FA(
    usuario: Usuario,
    twoFactorCodeDto: TwoFactorCodeDto,
  ): Promise<MensajeDto> {
    const user = await this.obtenerUsuarioConSecreto2FA(usuario);

    if (!user.isTwoFactorEnabled) {
      throw new BadRequestException(
        'El 2FA no está activado para este usuario',
      );
    }

    await this.verificarCodigo2FA(user.twoFactorSecret, twoFactorCodeDto.code);

    // Apagamos el 2FA y borramos el secreto: reactivarlo exige un generate nuevo
    await this.usuarioService.update2FASettings(usuario.id, {
      isTwoFactorEnabled: false,
      twoFactorSecret: '',
    });

    return {
      message: 'Autenticación de dos factores (2FA) desactivada con éxito',
    };
  }

  async authenticate2FA(
    usuario: Usuario,
    twoFactorCodeDto: TwoFactorCodeDto,
  ): Promise<Autenticar2FADto> {
    const user = await this.obtenerUsuarioConSecreto2FA(usuario);

    await this.verificarCodigo2FA(user.twoFactorSecret, twoFactorCodeDto.code);

    return {
      message: 'Autenticación de dos factores (2FA) confirmada con éxito',
      id: user.id,
      name: user.name,
      email: user.email,
      isActive: user.isActive,
      token: this.getJwtToken({
        id: usuario.id,
        email: usuario.email,
        tokenVersion: usuario.tokenVersion,
      }),
    };
  }

  async logout(usuario: Usuario): Promise<MensajeDto> {
    await this.usuarioService.updateLogout(usuario);

    return {
      message: 'Sesión cerrada con éxito',
    };
  }

  /**
   * Relee al usuario con sus secretos 2FA. El usuario que inyecta JwtStrategy
   * no trae twoFactorSecret ni isTwoFactorEnabled, así que hay que ir a la BD.
   */
  private async obtenerUsuarioConSecreto2FA(
    usuario: Usuario,
  ): Promise<Usuario> {
    const user = await this.usuarioService.findUserByEmail(usuario.email, {
      includeSecrets: true,
    });

    if (!user || !user.twoFactorSecret) {
      throw new BadRequestException(
        'No se ha iniciado el proceso de activación de 2FA para este usuario',
      );
    }

    return user;
  }

  private async verificarCodigo2FA(
    secret: string,
    code: string,
  ): Promise<void> {
    const result = await verify({ secret, token: code });

    if (!result.valid) {
      throw new UnauthorizedException(
        'El código de verificación es inválido o ya expiró',
      );
    }
  }

  /**
   * Forma única de responder con un usuario autenticado (register y login).
   * Se arma campo por campo: nunca se hace spread de la entidad para que
   * password, tokenVersion, twoFactorSecret e isTwoFactorEnabled no se filtren.
   */
  private aUsuarioAutenticado(usuario: Usuario): UsuarioAutenticadoDto {
    return {
      id: usuario.id,
      name: usuario.name,
      email: usuario.email,
      isActive: usuario.isActive,
      isTwoFactorEnabled: usuario.isTwoFactorEnabled,
      token: this.getJwtToken({
        id: usuario.id,
        email: usuario.email,
        tokenVersion: usuario.tokenVersion,
      }),
    };
  }

  private getJwtToken(payload: JwtPayload): string {
    return this.jwtService.sign(payload);
  }
}
