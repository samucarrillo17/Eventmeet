import { Injectable } from '@nestjs/common';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Usuario } from './entities/usuario.entity';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { JwtPayload } from './interfaces/jwt.interface';
import { LoginUserDto } from './dto/login-user.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';
import * as bcrypt from 'bcrypt';


@Injectable()
export class UsuarioService {
  constructor(
    @InjectRepository(Usuario)
    private userRepository: Repository<Usuario>,
    private readonly jwtService: JwtService,
  ) {}

  async create(createUsuarioDto: CreateUsuarioDto) {
    try {
      const usuario = this.userRepository.create(createUsuarioDto);
      await this.userRepository.save(usuario);
      const { password, ...result } = usuario;
      return {
        ...result,
        password: await bcrypt.hash(password, 10),
        token: this.getJwtToken({
          id: usuario.id,
          tokenVersion: usuario.tokenVersion,
        }),
      };
    } catch (err) {
      console.log(err);
      throw new Error('Error al crear el usuario');
    }
  }

  //!Utilizar cuando haga el fronted con Auth0

  // async findOrCreate(authUser: { userId: string; email: string }) {
  //   let user = await this.usersRepository.findOne({
  //     where: { auth0Id: authUser.userId },
  //   });

  //   if (!user) {
  //     // Primera vez que entra → lo registramos
  //     user = this.usersRepository.create({
  //       auth0Id: authUser.userId,
  //       email: authUser.email,
  //     });
  //     await this.usersRepository.save(user);
  //   }

  //   return user;
  // }

  async login(loginDto: LoginUserDto) {
    const usuario = await this.userRepository.findOne({
      where: {
        email: loginDto.email,
        password: loginDto.password,
      },
    });
    if (!usuario) {
      throw new Error('Credenciales inválidas');
    }
    return {
      ...usuario,
      token: this.getJwtToken({
        id: usuario.id,
        tokenVersion: usuario.tokenVersion,
      }),
    };
  }

  async update(usuario: Usuario, updateUsuarioDto: UpdateUsuarioDto) {
    const { email, ...update } = updateUsuarioDto
    let newTokenVersion = usuario.tokenVersion

    if(update.password){
      newTokenVersion = usuario.tokenVersion + 1

      update.password = await bcrypt.hash(update.password, 10);

      await this.userRepository.update(usuario.id, {
        ...update,
        tokenVersion: newTokenVersion,
      });
        
    }

    return {
      ...usuario,
      ...update,
      token: this.getJwtToken({
        id: usuario.id,
        tokenVersion: newTokenVersion,
      }),
    };

  }

  private getJwtToken(payload: JwtPayload) {
    const token = this.jwtService.sign(payload);
    return token;
  }
}
