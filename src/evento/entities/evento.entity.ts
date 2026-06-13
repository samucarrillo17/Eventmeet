import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  CreateDateColumn,
} from 'typeorm';
import { Usuario } from '../../usuario/entities/usuario.entity';
import { Reserva } from '../.././reserva/entities/reserva.entity';

@Entity('eventos')
export class Evento {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  title!: string;

  @Column('text')
  description!: string;

  @Column('timestamp')
  date!: Date;

  @Column()
  location!: string;

  @Column('int')
  capacity!: number;

  @Column('int')
  availableSeats!: number; // Este número bajará con cada reserva exitosa

  @CreateDateColumn()
  createdAt!: Date;

  // Relación: Quién organiza el evento
  @ManyToOne(() => Usuario, (usuario) => usuario.organizedEvents, {
    onDelete: 'CASCADE',
  })
  organizer!: Usuario;

  // Relación: Las reservas que tiene este evento
  @OneToMany(() => Reserva, (reserva) => reserva.event)
  reservations!: Reserva[];
}
