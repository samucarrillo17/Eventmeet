import { BadRequestException, Inject, Injectable, InternalServerErrorException, Logger, NotFoundException } from '@nestjs/common';
import { CreateEventoDto } from './dto/create-evento.dto';
import { UpdateEventoDto } from './dto/update-evento.dto';
import { Usuario } from '../usuario/entities/usuario.entity';
import { Evento } from './entities/evento.entity';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { EventoImagenes } from './entities/evento-imagenes.entity';
import { DataSource } from 'typeorm';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type{ Cache } from 'cache-manager';
import { RedisService } from '../redis/redis.service';

@Injectable()
export class EventoService {
  private readonly logger = new Logger('EventoService')

  constructor(
    @InjectRepository(Evento)
    private readonly eventoRepository: Repository<Evento>,

    @InjectRepository(EventoImagenes)
    private readonly eventoImagenesRepository: Repository<EventoImagenes>,

    private readonly dataSource: DataSource,

    @Inject(CACHE_MANAGER)
    private readonly cacheManager: Cache,
    private readonly redisService: RedisService,

  ) {}
  async create(createEventoDto: CreateEventoDto, usuario: Usuario) {
    try {
      const { imagenes = [], ...res } = createEventoDto;

      const imagenEntities = imagenes.map((url) =>
        this.eventoImagenesRepository.create({ url }),
      );

      const evento = this.eventoRepository.create({
        ...res,
        imagenes: imagenEntities,
        organizer: usuario,
        availableSeats: createEventoDto.capacity,
      });

      const eventoGuardado = await this.eventoRepository.save(evento);
      // Guardamos en cache el evento para utilizarse en el momento de inscribirse
      const event = {
        eventoId: eventoGuardado.id,
        cuposDisponibles: eventoGuardado.availableSeats,
      };
      const key = `event:${event.eventoId}`;
      await this.redisService.client.hset(key, {
        eventoId: eventoGuardado.id,
        cuposDisponibles: eventoGuardado.availableSeats,
      });

      return eventoGuardado;
    } catch (err) {
      this.handleDBException(err);
    }
  }

  findMyEvents(idUsuario: string) {
    try {
      const eventoBuilder = this.eventoRepository.createQueryBuilder('evento');
      eventoBuilder.leftJoinAndSelect('evento.organizer', 'usuario');
      eventoBuilder.where('usuario.id = :id', { id: idUsuario });
      return eventoBuilder.getMany();
    } catch (err) {
      console.log(err);
    }
  }

  findOne(term: string, idUsuario: string) {
    try {
      const eventoBuilder = this.eventoRepository.createQueryBuilder('evento');
      eventoBuilder.leftJoinAndSelect('evento.organizer', 'usuario');
      eventoBuilder.where('usuario.id = :id', { id: idUsuario });
      eventoBuilder.andWhere(
        'evento.title = :title OR evento.description = :description',
        {
          title: `%${term}%`,
          description: `%${term}%`,
        },
      );

      return eventoBuilder.getMany();
    } catch (err) {
      console.log(err);
    }
  }

  async findAll() {
    const key = 'event:all';
    const eventosCache = await this.cacheManager.get(key);

    if (eventosCache) {
      return eventosCache;
    }

    const [eventos, total] = await this.eventoRepository
      .createQueryBuilder('evento')
      .leftJoinAndSelect('evento.organizer', 'usuario')
      .addSelect(['usuario.id', 'usuario.name', 'usuario.email'])
      .leftJoin('evento.imagenes', 'images')
      .addSelect('images.url')
      .where('evento.availableSeats > 0')
      .orderBy('evento.date', 'DESC')
      .getManyAndCount();

    await this.cacheManager.set(key, eventos, 1000 * 60 * 10);
    return { eventos, total };
  }

  async update(id: string, updateEventoDto: UpdateEventoDto, usuario: Usuario) {
    const { imagenes, ...toUpdate } = updateEventoDto;

    // 1. Cargamos el evento con sus datos nuevos en memoria (Preload)
    const evento = await this.eventoRepository.preload({
      id,
      ...toUpdate,
    });

    if (!evento)
      throw new NotFoundException(`Evento con id ${id} no encontrado`);

    // 2. Abrimos la transacción automática
    return await this.dataSource.transaction(async (manager) => {
      if (imagenes) {
        // 🚨 Borramos las imágenes viejas usando el 'manager' de la transacción
        await manager.delete(EventoImagenes, { evento: { id } });

        // Mapeamos las nuevas URLs creando las entidades correspondientes
        evento.imagenes = imagenes.map((url) =>
          this.eventoImagenesRepository.create({ url }),
        );
      } else {
        // Si no mandaron imágenes nuevas, mantenemos las que ya tenía en la DB
        evento.imagenes = await this.eventoImagenesRepository.findBy({
          evento: { id },
        });
      }

      evento.organizer = usuario;

      // 3. Guardamos el evento y sus nuevas imágenes dentro de la transacción
      // Retornamos el resultado directo
      return await manager.save(evento);
    });
  }

  remove(id: number) {
    return `This action removes a #${id} evento`;
  }

  private handleDBException(error: any): never {
    //error 2305 es un error de violacion de restriccion de unicidad, es decir, que se esta intentando insertar un valor que ya existe en una columna que tiene una restriccion de unicidad
    if (error.code === '23505') {
      throw new BadRequestException(error.detail);
    }
    this.logger.error(error.message); // se le pasa el error.message para que se vea el error en los logs
    throw new InternalServerErrorException(
      'Unexpected error, check server logs',
    );
  }
}
