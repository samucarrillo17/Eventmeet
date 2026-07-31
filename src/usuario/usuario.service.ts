import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Usuario } from './entities/usuario.entity';
import { Repository } from 'typeorm';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';
import * as bcrypt from 'bcrypt';
import { AuthService } from '../auth/auth.service';
import { FindUserOptions } from '../auth/interfaces/FindUserOptions.interface';

@Injectable()
export class UsuarioService {
  constructor(
    @InjectRepository(Usuario)
    private userRepository: Repository<Usuario>,
  ) {}

  async create(createUsuarioDto: CreateUsuarioDto) {
    try {
      const hashpassword = await bcrypt.hash(createUsuarioDto.password, 10);
      const usuarioInstancia = this.userRepository.create({
        ...createUsuarioDto,
        password: hashpassword,
      });
      const usuarioBD = await this.userRepository.save(usuarioInstancia);

      return usuarioBD;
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
  async update(usuario: Usuario, updateUsuarioDto: UpdateUsuarioDto) {
    const { email, ...update } = updateUsuarioDto;
    const {tokenVersion, ...result} = usuario;
    let newTokenVersion = tokenVersion;

    if (update.password) {
      newTokenVersion = tokenVersion + 1;

      update.password = await bcrypt.hash(update.password, 10);

      await this.userRepository.update(usuario.id, {
        ...update,
        tokenVersion: newTokenVersion,
      });
    }

    return {
      ...result,
      ...update,
    };
  }

  async findUserByEmail(email: string, options?: FindUserOptions) {
    const query = this.userRepository
      .createQueryBuilder('user')
      .where('user.email = :email', { email });


    // 🛡️ Si piden la contraseña, la agregamos dinámicamente
    if (options?.includePassword) {
      query.addSelect('user.password');
    }

    // 🔑 Si necesitas los secretos del 2FA o el tokenVersion para auditorías
    if (options?.includeSecrets) {
      query.addSelect(['user.twoFactorSecret', 'user.tokenVersion', 'user.isTwoFactorEnabled']);
    }

    return await query.getOne();
  }

  async update2FASettings(
    userId: string,
    data: { twoFactorSecret?: string; isTwoFactorEnabled?: boolean },
  ) {
    const usuario = await this.userRepository.preload({
      id: userId,
      ...data,
    });

    if (!usuario) {
      throw new NotFoundException('Usuario no encontrado');
    }

    return await this.userRepository.save(usuario);
  }

  async updateLogout(usuario: Usuario) {
    await this.userRepository.update(usuario.id, {
      tokenVersion: usuario.tokenVersion + 1,
    });
  }

  async findUserByName(name: string) {
   try {  
     const query = this.userRepository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.organizedEvents', 'eventos')
      .where('user.name = :name', { name })
      .getOne();

    return query;
  }catch(err){
    console.log(err);
  }
}
}
