import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  CreateDateColumn,
  DeleteDateColumn,
  BeforeInsert,
  BeforeUpdate,
} from 'typeorm';
import { Usuario } from '../../usuario/entities/usuario.entity';
import { Reserva } from '../.././reserva/entities/reserva.entity';
import { EventoImagenes } from './evento-imagenes.entity';

@Entity('eventos')
export class Evento {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column('text', {
    unique: true
  })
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

  /** Soft delete: la fila se conserva y deja de aparecer en las consultas. */
  @DeleteDateColumn()
  deletedAt!: Date | null;

  @Column('text', {
    array: true,
    default: [],
  })
  tags!: string[];

  @OneToMany(() => EventoImagenes, (eventoImage) => eventoImage.evento, {
    cascade: true,
    eager: true,
  })
  imagenes?: EventoImagenes[];

  @Column('text', {
    unique: true,
  })
  slug!: string;

  // Relación: Quién organiza el evento
  @ManyToOne(() => Usuario, (usuario) => usuario.organizedEvents, {
    onDelete: 'CASCADE',
  })
  organizer!: Usuario;

  // Relación: Las reservas que tiene este evento
  @OneToMany(() => Reserva, (reserva) => reserva.event)
  reservations!: Reserva[];

  @BeforeInsert()
  checkSlugInsert() {
    if (!this.slug) {
      this.slug = this.title;
    }
    this.slug = this.slug
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^\w-]+/g, '');
  }

  @BeforeUpdate()
  checkSlugUpdate() {
    if (this.title) {
      this.slug = this.title
        .toLowerCase()
        .replace(/\s+/g, '-')
        .replace(/[^\w-]+/g, '');
    } else if (this.slug) {
      this.slug = this.slug
        .toLowerCase()
        .replace(/\s+/g, '-')
        .replace(/[^\w-]+/g, '');
    }
  }
}
