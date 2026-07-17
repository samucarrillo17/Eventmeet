import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { CreateReservaDto } from './dto/create-reserva.dto';
import { UpdateReservaDto } from './dto/update-reserva.dto';
import { Usuario } from '../usuario/entities/usuario.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Reserva } from './entities/reserva.entity';
import { Repository } from 'typeorm';
import { Evento } from '../evento/entities/evento.entity';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Injectable()
export class ReservaService {
  constructor(
    @InjectRepository(Reserva)
    private readonly reservaRepository: Repository<Reserva>,
    @InjectRepository(Evento)
    private readonly eventoRepository: Repository<Evento>,
    @InjectQueue('reservations') private reservationsQueue: Queue,
  ) {}
  async create(createReservaDto: CreateReservaDto, usuario: Usuario, eventId: string) {
    try {
      const { seatsCount } = createReservaDto;

      //Validaciones de existencia del evento y disponibilidad de asientos
      const evento = await this.eventoRepository.findOneBy({ id: eventId });
      if (!evento) {
        throw new NotFoundException(`Evento con ID ${eventId} no encontrado`);
      }

      if (evento.availableSeats < seatsCount) {
        throw new BadRequestException(
          `No hay suficientes asientos libres. Quedan ${evento.availableSeats} y solicitaste ${seatsCount}`,
        );
      }
      //Si pasa las validaciones necesarias para crear la reserva, metemos ese job en la cola de procesamiento
      const nuevaReserva = this.reservaRepository.create({
        user: usuario,
        event: evento,
        seatsCount: seatsCount,
        status: 'PENDING', // Estado inicial de la reserva
      });
      await this.reservaRepository.save(nuevaReserva);

      //Creamos el job en la cola de procesamiento
      await this.reservationsQueue.add(
        'process-reservation',
        {
          reservationId: nuevaReserva.id,
          userEmail: nuevaReserva.user.email,
          eventId: nuevaReserva.event!.id,
          seatsCount: nuevaReserva.seatsCount,
          availableSeats: nuevaReserva.event!.availableSeats,
          eventTitle: nuevaReserva.event!.title,
        },
        {
          attempts: 3,
          backoff: { type: 'exponential', delay: 1000 },
          removeOnComplete: true,
          removeOnFail: false,
        },
      );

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

  findAll() {
    return `This action returns all reserva`;
  }

  findOne(id: number) {
    return `This action returns a #${id} reserva`;
  }

  update(id: number, updateReservaDto: UpdateReservaDto) {
    return `This action updates a #${id} reserva`;
  }

  remove(id: number) {
    return `This action removes a #${id} reserva`;
  }

  async cancelarReserva(id: string, usuario: Usuario) {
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

    

    await this.reservationsQueue.add(
      'process-cancellation',
      {
        reservationId: reserva.id,
        eventId: reserva.event!.id,
        seatsCount: reserva.seatsCount,
        availableSeats: findEvent.availableSeats,
        eventTitle: findEvent.title,
      },
      {
        attempts: 3,
        backoff: { type: 'exponential', delay: 1000 },
        removeOnComplete: true,
        removeOnFail: false,
      },
    );
    


    return `Rerseva cancelada con éxito`;
  }
}
