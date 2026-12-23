import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  ManyToMany,
  JoinTable,
  CreateDateColumn,
  DeleteDateColumn,
  BeforeInsert,
  BeforeUpdate,
} from 'typeorm';
import { Usuario } from '../../usuario/entities/usuario.entity';
import { Reserva } from '../.././reserva/entities/reserva.entity';
import { EventoImagenes } from './evento-imagenes.entity';
import { Categoria } from '../../categoria/entities/categoria.entity';

@Entity('eventos')
export class Evento {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column('text', {
    unique: true,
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

  /** Precio del evento; 0 = gratis. Decimal en BD, número en la API. */
  @Column('decimal', {
    precision: 10,
    scale: 2,
    default: 0,
    transformer: {
      from: (value: string | number) => Number(value),
      to: (value: number) => value,
    },
  })
  price!: number;

  @CreateDateColumn()
  createdAt!: Date;

  /** Soft delete: la fila se conserva y deja de aparecer en las consultas. */
  @DeleteDateColumn()
  deletedAt!: Date | null;

  // Relación: Categorías predefinidas del catálogo (máx. 3, validado en DTO/servicio)
  @ManyToMany(() => Categoria, (categoria) => categoria.eventos)
  @JoinTable({
    name: 'evento_categorias',
    joinColumn: { name: 'eventoId', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'categoriaId', referencedColumnName: 'id' },
  })
  categorias!: Categoria[];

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
