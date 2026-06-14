import { Injectable } from '@nestjs/common';
import { CreateEventoDto } from './dto/create-evento.dto';
import { UpdateEventoDto } from './dto/update-evento.dto';
import { Usuario } from '../usuario/entities/usuario.entity';
import { Evento } from './entities/evento.entity';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';

@Injectable()
export class EventoService {
  constructor(
    @InjectRepository(Evento)
    private readonly eventoRepository: Repository<Evento>,
  ) {}
  async create(createEventoDto: CreateEventoDto, usuario: Usuario) {
    try {
      const evento = this.eventoRepository.create(createEventoDto);
      evento.organizer = usuario
      evento.availableSeats = evento.capacity;
      await this.eventoRepository.save(evento);
      return evento;
    } catch (err) {
      console.log(err);
    }
  }

  findAll(idUsuario: string) {
    try{
      const eventoBuilder = this.eventoRepository.createQueryBuilder('evento');
      eventoBuilder.leftJoinAndSelect('evento.organizer', 'usuario');
      eventoBuilder.where('usuario.id = :id', { id: idUsuario });
      return eventoBuilder.getMany();
    }catch(err){
      console.log(err)
    }
  }

  findOne(term: string, idUsuario: string) {
    try{
      const eventoBuilder = this.eventoRepository.createQueryBuilder('evento');
      eventoBuilder.leftJoinAndSelect('evento.organizer', 'usuario');
      eventoBuilder.where('usuario.id = :id', { id: idUsuario });
      eventoBuilder.andWhere('evento.title = :title OR evento.description = :description', 
        { 
          title: `%${term}%`, 
          description: `%${term}%` 
        });

      return eventoBuilder.getMany();
    }catch(err){
      console.log(err)
    }
  }

  update(id: number, updateEventoDto: UpdateEventoDto) {
    return `This action updates a #${id} evento`;
  }

  remove(id: number) {
    return `This action removes a #${id} evento`;
  }
}
