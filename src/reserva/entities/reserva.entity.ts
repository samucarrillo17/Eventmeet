import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
} from 'typeorm';
import { Usuario } from '../../usuario/entities/usuario.entity';
import { Evento } from '../../evento/entities/evento.entity';

@Entity('reservas')
export class Reserva {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column('int', { default: 1 })
  seatsCount!: number; // Cantidad de entradas reservadas

  @CreateDateColumn()
  createdAt!: Date;

  @Column()
  status!: string; // Estado de la reserva (Pendiente, Confirmada, Rechazada)

  // Relación: Qué usuario hizo la reserva
  @ManyToOne(() => Usuario, (usuario) => usuario.reservations, { onDelete: 'CASCADE' })
  user!: Usuario;

  // Relación: Para qué evento es la reserva
  @ManyToOne(() => Evento, (evento) => evento.reservations, {
    onDelete: 'CASCADE',
  })
  event!: Evento;
}
