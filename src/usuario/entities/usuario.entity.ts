import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { Evento } from '../../evento/entities/evento.entity';
import { Reserva } from '../../reserva/entities/reserva.entity';

@Entity('usuarios')
export class Usuario {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  name!: string;

  @Column({ unique: true })
  email!: string;

  @Column({ default: true })
  isActive!: boolean;

  @Column({ select: false })
  password!: string;

  @Column({ default: 1, select: false })
  tokenVersion!: number;

  @Column({ select: false, default: '' })
  twoFactorSecret!: string;

  @Column({ select: false, default: false })
  isTwoFactorEnabled!: boolean;

  // Relación: Eventos que este usuario ha organizado
  @OneToMany(() => Evento, (evento) => evento.organizer)
  organizedEvents!: Evento[];

  // Relación: Reservas que este usuario ha realizado
  @OneToMany(() => Reserva, (reserva) => reserva.user)
  reservations!: Reserva[];
}
