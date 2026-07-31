import { Module } from '@nestjs/common';
import { ReservaService } from './reserva.service';
import { ReservaController } from './reserva.controller';
import { Reserva } from './entities/reserva.entity';
import { TypeOrmModule } from '@nestjs/typeorm/dist/typeorm.module';
import { EventoModule } from '../evento/evento.module';
import { UsuarioModule } from '../usuario/usuario.module';
import { BullModule } from '@nestjs/bullmq';
import { ReservationsProcessor } from './processor/reservations.processor';
import { EmailService } from './email/email.service';
import { PassportModule } from '@nestjs/passport';
import { RedisModule } from '../redis/redis.module';

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'jwt' }),
    TypeOrmModule.forFeature([Reserva]),
    UsuarioModule,
    EventoModule,
    //Creacion de la cola bullMQ en redis
    BullModule.registerQueue({
      name: 'reservations',
    }),
    RedisModule,
  ],
  controllers: [ReservaController],
  providers: [ReservaService, ReservationsProcessor, EmailService],
})
export class ReservaModule {}
