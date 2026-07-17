import { Module } from '@nestjs/common';
import { EventoService } from './evento.service';
import { EventoController } from './evento.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Evento } from './entities/evento.entity';
import { UsuarioModule } from '../usuario/usuario.module';
import { PassportModule } from '@nestjs/passport';
import { EventoImagenes } from './entities/evento-imagenes.entity';

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'jwt' }),
    TypeOrmModule.forFeature([Evento,EventoImagenes]), 
    UsuarioModule
  ],
  controllers: [EventoController],
  providers: [EventoService],
  exports: [TypeOrmModule],
})
export class EventoModule {}
