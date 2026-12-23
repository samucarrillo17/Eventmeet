import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { CreateEventoDto } from './dto/create-evento.dto';
import { UpdateEventoDto } from './dto/update-evento.dto';
import { Usuario } from '../usuario/entities/usuario.entity';
import { Evento } from './entities/evento.entity';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { EventoImagenes } from './entities/evento-imagenes.entity';
import { DataSource } from 'typeorm';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import { RedisService } from '../redis/redis.service';
import { EventoPublicoDto } from './dto/evento-publico.dto';
import { InscritoEventoDto } from './dto/inscrito-evento.dto';
import { EventosListadoDto } from './dto/eventos-listado.dto';
import { OrganizadorEventoDto } from './dto/organizador-evento.dto';
import { MensajeDto } from './dto/mensaje.dto';
import { CategoriaService } from '../categoria/categoria.service';
import { aCategoriaPublicaDto } from '../categoria/dto/categoria-publica.dto';

@Injectable()
export class EventoService {
  private readonly logger = new Logger('EventoService');

  constructor(
    @InjectRepository(Evento)
    private readonly eventoRepository: Repository<Evento>,

    @InjectRepository(EventoImagenes)
    private readonly eventoImagenesRepository: Repository<EventoImagenes>,

    private readonly dataSource: DataSource,

    private readonly categoriaService: CategoriaService,

    @Inject(CACHE_MANAGER)
    private readonly cacheManager: Cache,
    private readonly redisService: RedisService,
  ) {}

  async create(
    createEventoDto: CreateEventoDto,
    usuarioId: string,
  ): Promise<EventoPublicoDto> {
    const {
      imagenes = [],
      categorias: categoriaSlugs,
      ...res
    } = createEventoDto;

    // Fuera del try: un slug inválido es 400, no un 500 de handleDBException
    const categorias =
      await this.categoriaService.obtenerPorSlugs(categoriaSlugs);

    try {
      const imagenEntities = imagenes.map((url) =>
        this.eventoImagenesRepository.create({ url }),
      );

      const evento = this.eventoRepository.create({
        ...res,
        price: createEventoDto.price ?? 0,
        categorias,
        imagenes: imagenEntities,
        organizer: { id: usuarioId },
        availableSeats: createEventoDto.capacity,
      });

      const eventoGuardado = await this.eventoRepository.save(evento);
      // Guardamos en cache el evento para utilizarse en el momento de inscribirse
      const key = `event:${eventoGuardado.id}`;
      await this.redisService.client.hset(key, {
        eventoId: eventoGuardado.id,
        cuposDisponibles: eventoGuardado.availableSeats,
      });

      await this.cacheManager.del('event:all');

      return await this.recargarDto(eventoGuardado.id);
    } catch (err) {
      this.handleDBException(err);
    }
  }

  async findMyEvents(idUsuario: string): Promise<EventoPublicoDto[]> {
    const eventoBuilder = this.eventoRepository.createQueryBuilder('evento');
    eventoBuilder.leftJoinAndSelect('evento.organizer', 'usuario');
    eventoBuilder.leftJoinAndSelect('evento.imagenes', 'imagen');
    eventoBuilder.leftJoinAndSelect('evento.categorias', 'categoria');
    eventoBuilder.where('usuario.id = :id', { id: idUsuario });

    const eventos = await eventoBuilder.getMany();

    return eventos.map((evento) => this.aEventoDto(evento));
  }

  /**
   * Búsqueda global (pública): por ID si `term` es UUID; si no, parcial e
   * insensible a mayúsculas por título, descripción, lugar, slug y
   * categoría (slug o nombre). Siempre devuelve un array.
   */
  async findOne(term: string): Promise<EventoPublicoDto[]> {
    const eventoBuilder = this.eventoRepository.createQueryBuilder('evento');
    eventoBuilder.leftJoinAndSelect('evento.organizer', 'usuario');
    eventoBuilder.leftJoinAndSelect('evento.imagenes', 'imagen');
    eventoBuilder.leftJoinAndSelect('evento.categorias', 'categoria');

    const esUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        term,
      );

    if (esUuid) {
      eventoBuilder.where('evento.id = :term', { term });
    } else {
      const buscado = `%${term.replace(/[\\%_]/g, '\\$&')}%`;
      eventoBuilder.where(
        `evento.title ILIKE :term
          OR evento.description ILIKE :term
          OR evento.location ILIKE :term
          OR evento.slug ILIKE :term
          OR categoria.slug ILIKE :term
          OR categoria.nombre ILIKE :term`,
        { term: buscado },
      );
    }

    eventoBuilder.orderBy('evento.date', 'DESC');

    const eventos = await eventoBuilder.getMany();

    return eventos.map((evento) => this.aEventoDto(evento));
  }

  /** Inscritos confirmados de un evento; solo su organizador puede verlos. */
  async findInscritos(
    idEvento: string,
    idUsuario: string,
  ): Promise<InscritoEventoDto[]> {
    const evento = await this.eventoRepository.findOne({
      where: { id: idEvento },
      relations: { organizer: true },
    });

    if (!evento) {
      throw new NotFoundException(
        `Evento con id ${idEvento} no encontrado`,
      );
    }

    if (evento.organizer.id !== idUsuario) {
      throw new ForbiddenException(
        'Solo el organizador puede ver los inscritos de este evento',
      );
    }

    const eventoConReservas = await this.eventoRepository
      .createQueryBuilder('evento')
      .innerJoinAndSelect('evento.reservations', 'reserva')
      .innerJoinAndSelect('reserva.user', 'usuario')
      .where('evento.id = :id', { id: idEvento })
      .andWhere('reserva.status = :status', { status: 'CONFIRMED' })
      .orderBy('reserva.createdAt', 'DESC')
      .getOne();

    return (eventoConReservas?.reservations ?? []).map((reserva) => ({
      reservaId: reserva.id,
      user: {
        id: reserva.user.id,
        name: reserva.user.name,
        email: reserva.user.email,
      },
      seatsCount: reserva.seatsCount,
      status: reserva.status,
      createdAt: reserva.createdAt,
    }));
  }

  async findAll(): Promise<EventosListadoDto> {
    const key = 'event:all';
    const eventosCache = await this.cacheManager.get<EventosListadoDto>(key);

    if (eventosCache) {
      return this.rehidratarListado(eventosCache);
    }

    const [eventos, total] = await this.eventoRepository
      .createQueryBuilder('evento')
      .leftJoinAndSelect('evento.organizer', 'usuario')
      .leftJoinAndSelect('evento.imagenes', 'imagen')
      .leftJoinAndSelect('evento.categorias', 'categoria')
      .addSelect(['usuario.id', 'usuario.name', 'usuario.email'])
      .where('evento.availableSeats > 0')
      .orderBy('evento.date', 'DESC')
      .addOrderBy('imagen.id', 'ASC')
      .addOrderBy('categoria.orden', 'ASC')
      .getManyAndCount();

    const listado: EventosListadoDto = {
      eventos: eventos.map((evento) => this.aEventoDto(evento)),
      total,
    };

    await this.cacheManager.set(key, listado, 1000 * 60 * 10);

    return listado;
  }

  async update(
    id: string,
    updateEventoDto: UpdateEventoDto,
    usuarioId: string,
  ): Promise<EventoPublicoDto> {
    const {
      imagenes,
      categorias: categoriaSlugs,
      ...toUpdate
    } = updateEventoDto;

    // Fuera de la transacción: un slug inválido es 400 y no toca la DB
    const categorias =
      categoriaSlugs !== undefined
        ? await this.categoriaService.obtenerPorSlugs(categoriaSlugs)
        : undefined;

    // 1. Cargamos el evento con sus datos nuevos en memoria (Preload)
    const evento = await this.eventoRepository.preload({
      id,
      ...toUpdate,
    });

    if (!evento)
      throw new NotFoundException(`Evento con id ${id} no encontrado`);

    // 2. Abrimos la transacción automática
    const eventoGuardado = await this.dataSource.transaction(
      async (manager) => {
        if (imagenes) {
          // ?? Borramos las imágenes viejas usando el 'manager' de la transacción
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

        // Categorías: las nuevas si las enviaron, las actuales si no
        evento.categorias =
          categorias ?? (await this.categoriaService.obtenerPorEventoId(id));

        evento.organizer = { id: usuarioId } as Usuario;

        // 3. Guardamos el evento y sus nuevas imágenes dentro de la transacción
        // Retornamos el resultado directo
        return await manager.save(evento);
      },
    );

    await this.cacheManager.del('event:all');

    return await this.recargarDto(eventoGuardado.id);
  }

  /** Recarga el evento con organizador e imágenes completos para armar el DTO. */
  private async recargarDto(id: string): Promise<EventoPublicoDto> {
    const evento = await this.eventoRepository.findOne({
      where: { id },
      relations: { organizer: true, imagenes: true, categorias: true },
    });

    if (!evento) {
      throw new NotFoundException(`Evento con id ${id} no encontrado`);
    }

    return this.aEventoDto(evento);
  }

  async remove(id: string): Promise<MensajeDto> {
    // Soft delete: el evento deja de aparecer pero la fila se conserva.
    const resultado = await this.eventoRepository.softDelete(id);

    if (!resultado.affected) {
      throw new NotFoundException(`Evento con id ${id} no encontrado`);
    }

    await this.cacheManager.del('event:all');
    await this.redisService.client.del(`event:${id}`);

    return { message: 'Evento eliminado con éxito' };
  }

  /** Forma única de responder con un evento: nunca se hace spread de la entidad. */
  private aEventoDto(evento: Evento): EventoPublicoDto {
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
      organizer: this.aOrganizadorDto(evento.organizer),
    };
  }

  private aOrganizadorDto(usuario: Usuario): OrganizadorEventoDto {
    return {
      id: usuario.id,
      name: usuario.name,
      email: usuario.email,
    };
  }

  /**
   * La caché de Redis guarda JSON: las fechas vuelven como string, así que
   * se reconstruyen al leer para que el DTO cumpla con su tipo.
   */
  private rehidratarListado(listado: EventosListadoDto): EventosListadoDto {
    return {
      total: listado.total,
      eventos: listado.eventos.map((evento) => ({
        ...evento,
        // Cachés previas a `price` no traen el campo: 0 = gratis.
        price: Number(evento.price ?? 0),
        date: this.aFecha(evento.date),
        createdAt: this.aFecha(evento.createdAt),
      })),
    };
  }

  private aFecha(valor: Date | string): Date {
    return valor instanceof Date ? valor : new Date(valor);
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
