import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Evento } from '../../evento/entities/evento.entity';

@Entity('categorias')
export class Categoria {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  /** Valor estable que viaja entre front y back, ej. 'musica'. */
  @Column('text', { unique: true })
  slug!: string;

  /** Texto visible para el usuario, ej. 'Música'. */
  @Column('text', { unique: true })
  nombre!: string;

  @Column('text', { nullable: true })
  descripcion!: string | null;

  /** Nombre del icono en el sistema de diseño del frontend, ej. 'music'. */
  @Column('text', { nullable: true })
  icono!: string | null;

  /** Color hex del badge en el frontend, ej. '#8b5cf6'. */
  @Column('text', { nullable: true })
  color!: string | null;

  /** Orden de aparición en filtros y selectores. */
  @Column('int', { default: 0 })
  orden!: number;

  @Column({ default: true })
  activo!: boolean;

  @CreateDateColumn()
  createdAt!: Date;

  @ManyToMany(() => Evento, (evento) => evento.categorias)
  eventos!: Evento[];
}
