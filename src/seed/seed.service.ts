import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { faker } from '@faker-js/faker';
import { Usuario } from '../usuario/entities/usuario.entity';
import { Evento } from '../evento/entities/evento.entity';
import { EventoImagenes } from '../evento/entities/evento-imagenes.entity';
import { RedisService } from '../redis/redis.service';
import { Categoria } from '../categoria/entities/categoria.entity';
import { CATEGORIAS_SEED } from '../categoria/categorias-catalogo';

@Injectable()
export class SeedService {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    @InjectRepository(Usuario)
    private readonly usuarioRepository: Repository<Usuario>,
    @InjectRepository(Evento)
    private readonly eventoRepository: Repository<Evento>,
    @InjectRepository(EventoImagenes)
    private readonly eventoImagenesRepository: Repository<EventoImagenes>,
    @InjectRepository(Categoria)
    private readonly categoriaRepository: Repository<Categoria>,
    private readonly redisService: RedisService,
  ) {}

  async runSeed() {
    this.logger.log('🌱 Iniciando proceso de Seed masivo...');

    await this.limpiarTablas();
    const categoriasGuardadas = await this.crearCategorias();
    this.logger.log(`✅ ${categoriasGuardadas.length} categorías creadas.`);
    const usuariosGuardados = await this.crearUsuarios(10);
    this.logger.log(`✅ ${usuariosGuardados.length} usuarios creados.`);

    const eventosGuardados = await this.crearEventos(
      usuariosGuardados,
      categoriasGuardadas,
      500,
    );
    await this.poblarRedisConEventos(eventosGuardados);

    await this.crearImagenesParaEventos(eventosGuardados);

    return 'Seed completado exitosamente.';
  }

  private async limpiarTablas() {
    await this.eventoImagenesRepository.query(
      'TRUNCATE TABLE evento_imagenes CASCADE',
    );
    await this.eventoRepository.query('TRUNCATE TABLE eventos CASCADE');
    await this.categoriaRepository.query('TRUNCATE TABLE categorias CASCADE');
    await this.usuarioRepository.query('TRUNCATE TABLE usuarios CASCADE');
  }

  private async crearCategorias(): Promise<Categoria[]> {
    const entidades = this.categoriaRepository.create(CATEGORIAS_SEED);
    return await this.categoriaRepository.save(entidades);
  }

  private async crearUsuarios(cantidad: number): Promise<Usuario[]> {
    const usuarios: Partial<Usuario>[] = [];

    for (let i = 0; i < cantidad; i++) {
      usuarios.push({
        name: faker.person.fullName(),
        email: faker.internet.email().toLowerCase(),
        password: '123456',
      });
    }

    // Insertamos en bloque
    const entidades = this.usuarioRepository.create(usuarios);
    return await this.usuarioRepository.save(entidades);
  }

  private async crearEventos(
    usuarios: Usuario[],
    categorias: Categoria[],
    cantidad: number,
  ): Promise<Evento[]> {
    const eventos: Partial<Evento>[] = [];

    for (let i = 0; i < cantidad; i++) {
      // Elegimos un organizador al azar del array
      const organizadorAzar = faker.helpers.arrayElement(usuarios);
      const capacity = faker.number.int({ min: 10, max: 200 });

      const title = faker.company.catchPhrase();

      eventos.push({
        title,
        slug: faker.helpers.slugify(title).toLowerCase(),
        description: faker.lorem.paragraph(),
        location: faker.location.city(),
        capacity,
        availableSeats: capacity, // Inicialmente lleno
        date: faker.date.future(),
        organizer: organizadorAzar,
        categorias: faker.helpers.arrayElements(categorias, {
          min: 1,
          max: 2,
        }),
      });
    }

    // Usamos save() pasando todo el array para hacerlo en una sola transacción
    const entidades = this.eventoRepository.create(eventos);
    return await this.eventoRepository.save(entidades, { chunk: 100 }); // Guarda en bloques de 100
  }

  private async crearImagenesParaEventos(eventos: Evento[]) {
    const imagenes: Partial<EventoImagenes>[] = [];

    for (const evento of eventos) {
      // Generamos entre 1 y 3 imágenes por evento
      const numImagenes = faker.number.int({ min: 1, max: 3 });

      for (let i = 0; i < numImagenes; i++) {
        imagenes.push({
          url: faker.image.urlLoremFlickr({ category: 'concert' }),
          evento: evento,
        });
      }
    }

    const entidades = this.eventoImagenesRepository.create(imagenes);
    await this.eventoImagenesRepository.save(entidades, { chunk: 200 });
  }

  private async poblarRedisConEventos(eventos: Evento[]) {
    // Abrimos un pipeline para empaquetar todas las órdenes
    const pipeline = this.redisService.client.pipeline();

    for (const evento of eventos) {
      const key = `event:${evento.id}`;
      pipeline.hset(key, {
        eventoId: evento.id,
        cuposDisponibles: evento.availableSeats,
      });
    }

    // Ejecutamos las miles de escrituras en Redis en una sola llamada de red
    await pipeline.exec();
    this.logger.log(
      `⚡ ${eventos.length} eventos cargados en Redis vía Pipeline.`,
    );
  }
}
