import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Evento } from './evento.entity';

@Entity({ name: 'evento_imagenes' })
export class EventoImagenes {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('text')
  url!: string;

  @ManyToOne(() => Evento, (evento) => evento.imagenes, {
    onDelete: 'CASCADE',
  })
  evento!: Evento;
}
