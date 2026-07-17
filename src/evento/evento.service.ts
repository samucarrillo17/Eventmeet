import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateEventoDto } from './dto/create-evento.dto';
import { UpdateEventoDto } from './dto/update-evento.dto';
import { Usuario } from '../usuario/entities/usuario.entity';
import { Evento } from './entities/evento.entity';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { EventoImagenes } from './entities/evento-imagenes.entity';
import { DataSource } from 'typeorm';

@Injectable()
export class EventoService {
  constructor(
    @InjectRepository(Evento)
    private readonly eventoRepository: Repository<Evento>,

    @InjectRepository(EventoImagenes)
    private readonly eventoImagenesRepository: Repository<EventoImagenes>,
    private readonly dataSource: DataSource,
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

      await this.eventoRepository.save(evento);
      return evento;
    } catch (err) {
      console.log(err);
    }
  }

  findAll(idUsuario: string) {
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
}
