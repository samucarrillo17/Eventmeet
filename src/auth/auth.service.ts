import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { LoginUserDto } from './dto/login-user.dto';
import { JwtService } from '@nestjs/jwt';
import { UsuarioService } from '../usuario/usuario.service';
import { registerUserDto } from './dto/register-user.dto';
import * as bcrypt from 'bcrypt';
import { JwtPayload } from './interfaces/jwt.interface';
import {generateSecret, generateURI,verify } from 'otplib';
import { Usuario } from '../usuario/entities/usuario.entity';
import * as qrcode from 'qrcode';
import { TwoFactorCodeDto } from './dto/2faCode.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly usuarioService: UsuarioService,
    private readonly jwtService: JwtService,
  ) {}

  async register(registerDto: registerUserDto) {
    const nuevoUsuario = await this.usuarioService.create(registerDto);
    const {
      password,
      tokenVersion,
      twoFactorSecret,
      isTwoFactorEnabled,
      ...result
    } = nuevoUsuario;

    const token = this.getJwtToken({
      id: nuevoUsuario.id,
      email: nuevoUsuario.email,
      tokenVersion: nuevoUsuario.tokenVersion,
    });

    return {
      ...result,
      token,
    };
  }

  async login(loginDto: LoginUserDto) {
    const { email, password } = loginDto;
    const existingUser = await this.usuarioService.findUserByEmail(email, {
      includeSecrets: true,
      includePassword: true,
    });
    if (!existingUser ||!bcrypt.compareSync(password, existingUser.password)) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    if (existingUser.isTwoFactorEnabled) {
        return {
          message: 'Requiere la validacion de 2FA',
          token: this.getJwtToken({
            id: existingUser.id,
            email: existingUser.email,
            tokenVersion: existingUser.tokenVersion,
            require2FA: true,
          }),
        }
    }

    const {password:_,tokenVersion,isTwoFactorEnabled,twoFactorSecret,isActive,...result} = existingUser;

    return {
      ...result,
      token: this.getJwtToken({
        id: existingUser.id,
        email: existingUser.email,
        tokenVersion: existingUser.tokenVersion,
      }),
    };
  }

  async generate2FA(usuario: Usuario) {
    const secret = generateSecret();

    await this.usuarioService.update2FASettings(usuario.id, {
      twoFactorSecret: secret,
    });

  const uri = generateURI({
    issuer: 'Eventify', 
    label: usuario.email,       
    secret,
  });

  // 4. Convertir esa URI de texto en una imagen Base64 (Data URI)
  const qrCodeImageUrl = await qrcode.toDataURL(uri);

  // 5. Retornamos el QR en formato imagen y el secreto (por si quieren meterlo manual sin cámara)
  return {
    secret,
    qrCode: qrCodeImageUrl,
  };
  }

  async turnOn2FA(usuario: Usuario, twoFactorCodeDto: TwoFactorCodeDto) {
    const { code } = twoFactorCodeDto;
    const user = await this.usuarioService.findUserByEmail(usuario.email, {
      includeSecrets: true,
    });

    if (!user || !user.twoFactorSecret) {
      throw new BadRequestException(
        'No se ha iniciado el proceso de activación de 2FA para este usuario',
      );
    }

    const result = await verify({
      secret: user.twoFactorSecret,
      token: code,
    });

    // Si la librería devuelve un objeto con .valid, usamos result.valid.
    // Si devuelve directamente un booleano, usa solo "if (!result)"
    if (!result.valid) {
      throw new UnauthorizedException(
        'El código de verificación es inválido o ya expiró',
      );
    }

    // 3. Si es válido, ¡activamos el 2FA oficialmente en la base de datos!
    await this.usuarioService.update2FASettings(usuario.id, {
      isTwoFactorEnabled: true,
    });

    return {
      message: 'Autenticación de dos factores (2FA) activada con éxito',
    };
  }

  async authenticate2FA(usuario: Usuario, twoFactorCodeDto: TwoFactorCodeDto) {
    const { code } = twoFactorCodeDto;
    const user = await this.usuarioService.findUserByEmail(usuario.email, {
      includeSecrets: true,
    });

    if (!user || !user.twoFactorSecret) {
      throw new BadRequestException(
        'No se ha iniciado el proceso de activación de 2FA para este usuario',
      );
    }

    const result = await verify({
      secret: user.twoFactorSecret,
      token: code,
    });

    if (!result.valid) {
      throw new UnauthorizedException(
        'El código de verificación es inválido o ya expiró',
      );
    }

    return {
      message: 'Autenticación de dos factores (2FA) confirmada con éxito',
      token: this.getJwtToken({
        id: usuario.id,
        email: usuario.email,
        tokenVersion: usuario.tokenVersion,
      }),
    }
  }

  async logout(usuario: Usuario) {
    await this.usuarioService.updateLogout(usuario);
    return {
      message: 'Sesión cerrada con éxito',
    }
  }

  private getJwtToken(payload: JwtPayload) {
    const token = this.jwtService.sign(payload);
    return token;
  }
}
