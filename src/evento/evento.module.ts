import { Module } from '@nestjs/common';
import { EventoService } from './evento.service';
import { EventoController } from './evento.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Evento } from './entities/evento.entity';
import { UsuarioModule } from '../usuario/usuario.module';

@Module({
  imports: [TypeOrmModule.forFeature([Evento]), UsuarioModule],
  controllers: [EventoController],
  providers: [EventoService],
  exports: [TypeOrmModule],
})
export class EventoModule {}
