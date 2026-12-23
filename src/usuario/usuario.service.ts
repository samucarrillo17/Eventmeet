import {
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Usuario } from './entities/usuario.entity';
import { Repository } from 'typeorm';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';
import * as bcrypt from 'bcrypt';
import { FindUserOptions } from '../auth/interfaces/FindUserOptions.interface';
import { UsuarioPublicoDto } from './dto/usuario-publico.dto';
import { UsuarioConEventosDto } from './dto/usuario-con-eventos.dto';
import { Evento } from '../evento/entities/evento.entity';
import { EventoPublicoDto } from '../evento/dto/evento-publico.dto';
import { aCategoriaPublicaDto } from '../categoria/dto/categoria-publica.dto';

@Injectable()
export class UsuarioService {
  private readonly logger = new Logger('UsuarioService');

  constructor(
    @InjectRepository(Usuario)
    private userRepository: Repository<Usuario>,
  ) {}

  async create(createUsuarioDto: CreateUsuarioDto): Promise<UsuarioPublicoDto> {
    try {
      const hashpassword = await bcrypt.hash(createUsuarioDto.password, 10);
      const usuarioInstancia = this.userRepository.create({
        ...createUsuarioDto,
        password: hashpassword,
      });
      const usuarioBD = await this.userRepository.save(usuarioInstancia);

      return this.aUsuarioPublicoDto(usuarioBD);
    } catch (err) {
      this.logger.error(err instanceof Error ? err.message : String(err));
      throw new InternalServerErrorException('Error al crear el usuario');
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
  async update(
    usuario: Usuario,
    updateUsuarioDto: UpdateUsuarioDto,
  ): Promise<UsuarioPublicoDto> {
    const cambios: Partial<Usuario> = {};

    if (updateUsuarioDto.name !== undefined) {
      cambios.name = updateUsuarioDto.name;
    }

    if (updateUsuarioDto.password) {
      cambios.password = await bcrypt.hash(updateUsuarioDto.password, 10);
      cambios.tokenVersion = usuario.tokenVersion + 1;
    }

    if (Object.keys(cambios).length > 0) {
      await this.userRepository.update(usuario.id, cambios);
    }

    const actualizado = await this.userRepository.findOneBy({ id: usuario.id });

    if (!actualizado) {
      throw new NotFoundException('Usuario no encontrado');
    }

    return this.aUsuarioPublicoDto(actualizado);
  }

  async findUserByEmail(
    email: string,
    options?: FindUserOptions,
  ): Promise<Usuario | null> {
    const query = this.userRepository
      .createQueryBuilder('user')
      .where('user.email = :email', { email });

    // 🛡️ Si piden la contraseña, la agregamos dinámicamente
    if (options?.includePassword) {
      query.addSelect('user.password');
    }

    // 🔑 Si necesitas los secretos del 2FA o el tokenVersion para auditorías
    if (options?.includeSecrets) {
      query.addSelect([
        'user.twoFactorSecret',
        'user.tokenVersion',
        'user.isTwoFactorEnabled',
      ]);
    }

    return await query.getOne();
  }

  async update2FASettings(
    userId: string,
    data: { twoFactorSecret?: string; isTwoFactorEnabled?: boolean },
  ): Promise<Usuario> {
    const usuario = await this.userRepository.preload({
      id: userId,
      ...data,
    });

    if (!usuario) {
      throw new NotFoundException('Usuario no encontrado');
    }

    return await this.userRepository.save(usuario);
  }

  async updateLogout(usuario: Usuario): Promise<void> {
    await this.userRepository.update(usuario.id, {
      tokenVersion: usuario.tokenVersion + 1,
    });
  }

  async findUserByName(name: string): Promise<UsuarioConEventosDto | null> {
    const usuario = await this.userRepository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.organizedEvents', 'eventos')
      .leftJoinAndSelect('eventos.categorias', 'categoria')
      .where('user.name = :name', { name })
      .getOne();

    if (!usuario) {
      return null;
    }

    return this.aUsuarioConEventosDto(usuario);
  }

  /** Forma única de exponer un usuario: nunca se devuelve la entidad cruda. */
  private aUsuarioPublicoDto(usuario: Usuario): UsuarioPublicoDto {
    return {
      id: usuario.id,
      name: usuario.name,
      email: usuario.email,
      isActive: usuario.isActive,
      isTwoFactorEnabled: usuario.isTwoFactorEnabled,
    };
  }

  private aUsuarioConEventosDto(usuario: Usuario): UsuarioConEventosDto {
    return {
      ...this.aUsuarioPublicoDto(usuario),
      organizedEvents: (usuario.organizedEvents ?? []).map((evento) =>
        this.aEventoDto(evento, usuario),
      ),
    };
  }

  private aEventoDto(evento: Evento, organizer: Usuario): EventoPublicoDto {
    return {
      id: evento.id,
      title: evento.title,
      description: evento.description,
      date: this.aFecha(evento.date),
      location: evento.location,
      capacity: evento.capacity,
      availableSeats: evento.availableSeats,
      price: Number(evento.price ?? 0),
      createdAt: this.aFecha(evento.createdAt),
      categorias: (evento.categorias ?? []).map(aCategoriaPublicaDto),
      slug: evento.slug,
      imagenes: (evento.imagenes ?? []).map((imagen) => ({
        id: imagen.id,
        url: imagen.url,
      })),
      organizer: {
        id: organizer.id,
        name: organizer.name,
        email: organizer.email,
      },
    };
  }

  private aFecha(valor: Date | string): Date {
    return valor instanceof Date ? valor : new Date(valor);
  }
}
