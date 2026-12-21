import {
  BadRequestException,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import { CreateReservaDto } from './dto/create-reserva.dto';
import { Usuario } from '../usuario/entities/usuario.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Reserva } from './entities/reserva.entity';
import { Repository } from 'typeorm';
import { Evento } from '../evento/entities/evento.entity';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { DECREMENT_CUPO_SCRIPT } from '../redis/scripts/decrement-cupo.lua';
import { RedisService } from '../redis/redis.service';
import { CrearReservaResponseDto } from './dto/crear-reserva-response.dto';
import { MensajeDto } from './dto/mensaje.dto';
import { ReservaResponseDto } from './dto/reserva-response.dto';
import {
  ProcessCancellationJobData,
  ProcessReservationJobData,
  ReservationJobData,
} from './interfaces/reserva-job.interface';

@Injectable()
export class ReservaService {
  constructor(
    @InjectRepository(Reserva)
    private readonly reservaRepository: Repository<Reserva>,
    @InjectRepository(Evento)
    private readonly eventoRepository: Repository<Evento>,
    @InjectQueue('reservations') private reservationsQueue: Queue<ReservationJobData>,
    private readonly redisService: RedisService,
    @Inject(CACHE_MANAGER)
    private readonly cacheManager: Cache,
  ) {}
  async create(
    createReservaDto: CreateReservaDto,
    usuario: Usuario,
    eventId: string,
  ): Promise<CrearReservaResponseDto> {
    try {
      const { seatsCount } = createReservaDto;
      const key = `event:${eventId}`;
      let existiKey = await this.redisService.client.exists(key);

      if (!existiKey) {
        const eventoDB = await this.eventoRepository.findOneBy({ id: eventId });
        if (!eventoDB) {
          throw new NotFoundException(`Evento con ID ${eventId} no encontrado`);
        }

        // Inicializamos Redis para que el Script de Lua tenga qué restar
        await this.redisService.client.hset(key, {
          eventoId: eventoDB.id,
          cuposDisponibles: eventoDB.availableSeats,
        });
      }

      const resultado = await this.redisService.client.eval(
        DECREMENT_CUPO_SCRIPT,
        1,
        key,
        seatsCount.toString(),
      );

      if (resultado === -2) {
        throw new NotFoundException('Evento no encontrado en cache');
      }

      if (resultado === -1) {
        throw new BadRequestException('No hay cupos disponibles');
      }

      // Los cupos ya bajaron en Redis: sin esto, el listado cacheado
      // (`event:all` de EventoService.findAll) seguiría mostrando el
      // número viejo hasta que venza su TTL.
      await this.cacheManager.del('event:all');

      const nuevaReserva = this.reservaRepository.create({
        user: usuario,
        event: {id: eventId} as Evento,
        seatsCount: seatsCount,
        status: 'PENDING',
      });
      await this.reservaRepository.save(nuevaReserva);

      //Creamos el job en la cola de procesamiento
      const reservationJob: ProcessReservationJobData = {
        reservationId: nuevaReserva.id,
        userId: usuario.id,
        userEmail: usuario.email,
        eventId: eventId,
        seatsCount: seatsCount,
      };
      await this.reservationsQueue.add('process-reservation', reservationJob, {
        // jobId determinístico: BullMQ deduplica un segundo encolado de la
        // misma reserva en vez de crear un job duplicado.
        jobId: `process-reservation-${nuevaReserva.id}`,
        attempts: 3,
        backoff: { type: 'exponential', delay: 1000 },
        removeOnComplete: true,
        removeOnFail: false,
      });

      return {
        message:
          'Reserva realizada con éxito, te enviaremos un email de confirmación',
        reservaId: nuevaReserva.id,
      };

    } catch (err) {
      console.log(err);
      if (
        err instanceof BadRequestException ||
        err instanceof NotFoundException
      ) {
        throw err;
      }

      // Si es un error desconocido de la base de datos, lanzas un 500
      throw new InternalServerErrorException('Error inesperado en el servidor');
    }
  }

  async findMyReservations(usuario: Usuario): Promise<ReservaResponseDto[]> {
    const reservas = await this.reservaRepository.find({
      where: { user: { id: usuario.id } },
      relations: ['event'],
      order: { createdAt: 'DESC' },
    });

    return reservas.map((reserva) => this.aReservaDto(reserva));
  }

  async findMyReservationById(
    id: string,
    usuario: Usuario,
  ): Promise<ReservaResponseDto> {
    const reserva = await this.reservaRepository.findOne({
      where: {
        id,
        user: { id: usuario.id },
      },
      relations: ['event'],
    });

    if (!reserva) {
      throw new NotFoundException(`Reserva con ID ${id} no encontrada`);
    }

    return this.aReservaDto(reserva);
  }

  /** Forma única de responder con una reserva: nunca se hace spread de la entidad. */
  private aReservaDto(reserva: Reserva): ReservaResponseDto {
    return {
      id: reserva.id,
      seatsCount: reserva.seatsCount,
      status: reserva.status,
      createdAt: this.aFecha(reserva.createdAt),
      event: reserva.event
        ? {
            id: reserva.event.id,
            title: reserva.event.title,
            date: this.aFecha(reserva.event.date),
            location: reserva.event.location,
            slug: reserva.event.slug,
          }
        : null,
    };
  }

  private aFecha(valor: Date | string): Date {
    return valor instanceof Date ? valor : new Date(valor);
  }

  async cancelarReserva(id: string, usuario: Usuario): Promise<MensajeDto> {
   const reserva = await this.reservaRepository.findOne({
     where: {
       id: id,
       status: 'CONFIRMED',
       user: {id: usuario.id},
     },
     relations: ['event'], 
   });

    if (!reserva) {
      throw new NotFoundException(`Reserva con ID ${id} no encontrada`);
    }

    const findEvent = await this.eventoRepository.findOneBy({
      id: reserva.event.id,
    });

    if (!findEvent) {
      throw new NotFoundException(`Evento con ID ${reserva.event!.id} no encontrado`);
    }

    

    const cancellationJob: ProcessCancellationJobData = {
      reservationId: reserva.id,
      eventId: reserva.event!.id,
      seatsCount: reserva.seatsCount,
      eventTitle: findEvent.title,
    };
    await this.reservationsQueue.add('process-cancellation', cancellationJob, {
      jobId: `process-cancellation-${reserva.id}`,
      attempts: 3,
      backoff: { type: 'exponential', delay: 1000 },
      removeOnComplete: true,
      removeOnFail: false,
    });

    return { message: 'Reserva cancelada con éxito' };
  }
}
