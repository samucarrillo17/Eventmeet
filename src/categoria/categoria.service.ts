import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Categoria } from './entities/categoria.entity';
import {
  aCategoriaPublicaDto,
  CategoriaPublicaDto,
} from './dto/categoria-publica.dto';

@Injectable()
export class CategoriaService {
  constructor(
    @InjectRepository(Categoria)
    private readonly categoriaRepository: Repository<Categoria>,
  ) {}

  async findAll(): Promise<CategoriaPublicaDto[]> {
    const categorias = await this.categoriaRepository.find({
      where: { activo: true },
      order: { orden: 'ASC', nombre: 'ASC' },
    });

    return categorias.map(aCategoriaPublicaDto);
  }

  /**
   * Resuelve slugs a categorías activas, conservando el orden enviado.
   * Rechaza duplicados y slugs que no existen en el catálogo.
   */
  async obtenerPorSlugs(slugs: string[]): Promise<Categoria[]> {
    const normalizados = slugs.map((slug) => slug.trim().toLowerCase());

    if (new Set(normalizados).size !== normalizados.length) {
      throw new BadRequestException(
        'categorias no debe contener slugs duplicados',
      );
    }

    const encontradas = await this.categoriaRepository.find({
      where: { slug: In(normalizados), activo: true },
    });

    const encontradasPorSlug = new Map(
      encontradas.map((categoria) => [categoria.slug, categoria]),
    );

    const invalidos = normalizados.filter(
      (slug) => !encontradasPorSlug.has(slug),
    );

    if (invalidos.length > 0) {
      throw new BadRequestException(
        `Categorías inválidas o inactivas: ${invalidos.join(', ')}`,
      );
    }

    return normalizados.map((slug) => encontradasPorSlug.get(slug)!);
  }

  /** Categorías actuales de un evento (para no perderlas al actualizar). */
  async obtenerPorEventoId(eventoId: string): Promise<Categoria[]> {
    return this.categoriaRepository.find({
      where: { eventos: { id: eventoId } },
      order: { orden: 'ASC', nombre: 'ASC' },
    });
  }
}
