/** Catálogo inicial de categorías: lo siembra el seed en la tabla. */
export interface CategoriaSemilla {
  slug: string;
  nombre: string;
  descripcion: string;
  icono: string;
  color: string;
  orden: number;
}

export const CATEGORIAS_SEED: CategoriaSemilla[] = [
  {
    slug: 'musica',
    nombre: 'Música',
    descripcion: 'Conciertos, festivales y DJ sets',
    icono: 'music',
    color: '#8b5cf6',
    orden: 1,
  },
  {
    slug: 'teatro',
    nombre: 'Teatro y danza',
    descripcion: 'Obras, musicales y ballet',
    icono: 'drama',
    color: '#ec4899',
    orden: 2,
  },
  {
    slug: 'deportes',
    nombre: 'Deportes',
    descripcion: 'Fútbol, running, crossfit y más',
    icono: 'trophy',
    color: '#22c55e',
    orden: 3,
  },
  {
    slug: 'gastronomia',
    nombre: 'Gastronomía',
    descripcion: 'Catas, ferias foodie y clases de cocina',
    icono: 'utensils',
    color: '#f97316',
    orden: 4,
  },
  {
    slug: 'tecnologia',
    nombre: 'Tecnología',
    descripcion: 'Hackathons, lanzamientos y meetups tech',
    icono: 'cpu',
    color: '#3b82f6',
    orden: 5,
  },
  {
    slug: 'negocios',
    nombre: 'Negocios y networking',
    descripcion: 'Conferencias, networking y emprendimiento',
    icono: 'briefcase',
    color: '#64748b',
    orden: 6,
  },
  {
    slug: 'educacion',
    nombre: 'Educación y talleres',
    descripcion: 'Cursos y workshops',
    icono: 'graduation-cap',
    color: '#06b6d4',
    orden: 7,
  },
  {
    slug: 'arte-y-cultura',
    nombre: 'Arte y cultura',
    descripcion: 'Exposiciones, ferias de arte y cine',
    icono: 'palette',
    color: '#f59e0b',
    orden: 8,
  },
  {
    slug: 'salud-y-bienestar',
    nombre: 'Salud y bienestar',
    descripcion: 'Yoga, meditación y wellness',
    icono: 'heart-pulse',
    color: '#10b981',
    orden: 9,
  },
  {
    slug: 'voluntariado',
    nombre: 'Voluntariado',
    descripcion: 'Limpiezas, bancos de alimentos y apoyo comunitario',
    icono: 'heart-handshake',
    color: '#ef4444',
    orden: 10,
  },
];
