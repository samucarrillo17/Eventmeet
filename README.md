# 🎟️ Eventify

Eventify es una API REST para la creación y gestión de eventos, donde los organizadores pueden publicar eventos con cupos limitados y los usuarios pueden reservar uno o varios cupos de forma segura, incluso bajo alta concurrencia.

El proyecto está construido con **NestJS**, priorizando buenas prácticas de arquitectura backend: autenticación robusta, manejo de concurrencia con Redis, procesamiento asíncrono con colas, y separación clara de responsabilidades.

---

## 📌 Características principales

- **Creación y gestión de eventos**, con múltiples imágenes por evento.
- **Reservas de cupos**: los usuarios pueden apartar uno o varios cupos a la vez para un evento.
- **Autenticación en dos factores (2FA)** mediante código QR compatible con Google Authenticator.
- **Cache de consultas frecuentes** con Redis.
- **Control de concurrencia en tiempo real** para evitar sobreventa de cupos.
- **Procesamiento asíncrono** de reservas con colas (BullMQ).
- **Subida de múltiples imágenes** por evento a Cloudinary.

---

## 🛠️ Stack tecnológico

| Tecnología | Uso en el proyecto |
|---|---|
| **NestJS** | Framework backend, arquitectura modular |
| **TypeORM** | ORM para PostgreSQL |
| **PostgreSQL** | Base de datos relacional principal |
| **Redis** | Cache de consultas + control de concurrencia en reservas |
| **BullMQ** | Colas de procesamiento asíncrono |
| **Cloudinary** | Almacenamiento y entrega de imágenes |
| **Passport + JWT** | Autenticación |
| **TOTP (Google Authenticator)** | Autenticación en dos factores |

---

## 🧩 Entidades principales

- **Usuario**: cuenta del organizador o del asistente.
- **Evento**: contiene la información del evento, cupos totales y disponibles.
- **EventoImagenes**: relación uno a muchos para las imágenes asociadas a un evento (Cloudinary).
- **Reserva**: representa la inscripción de un usuario a un evento, con estado (`PENDING` → `CONFIRMED`).

---

## 🔐 Autenticación con 2FA (QR)

El flujo de autenticación de dos factores está implementado así:

1. El usuario activa 2FA desde su cuenta.
2. El backend genera un secreto TOTP y lo entrega como código QR.
3. El usuario escanea el QR con Google Authenticator (o cualquier app compatible con TOTP).
4. En cada inicio de sesión posterior, además de sus credenciales, el usuario debe ingresar el código de 6 dígitos generado por la app, que el backend valida contra el secreto sincronizado.

Esto añade una capa de seguridad real más allá del usuario/contraseña, algo poco común en proyectos de portafolio y bastante valorado en un backend orientado a producción.

---

## ⚡ Cache de consultas con Redis

Las consultas frecuentes (por ejemplo, el detalle de un evento) se cachean en Redis para reducir la carga sobre PostgreSQL y disminuir la latencia de respuesta, evitando ir a la base de datos en cada petición cuando el dato no ha cambiado.

---

## 🧠 El problema de concurrencia en las reservas (y por qué importa)

Este es el punto técnico más interesante del proyecto, así que vale la pena explicarlo con detalle.

### El problema

Cuando un evento tiene cupos limitados y varios usuarios intentan reservar **al mismo tiempo**, existe una condición de carrera clásica (*race condition*): si dos peticiones leen el número de cupos disponibles antes de que cualquiera de las dos lo actualice, ambas pueden "ver" un cupo libre y reservarlo, resultando en sobreventa.

Hacer esta verificación directamente contra PostgreSQL con bloqueos (*locks* pesimistas) es una opción válida, pero no escala bien: bajo mucha concurrencia, las transacciones empiezan a esperar unas a otras (*lock contention*), lo que puede degradar el rendimiento de toda la base de datos.

### La solución: operación atómica en Redis

Cada evento mantiene su conteo de cupos disponibles en Redis. Al momento de reservar, se ejecuta un **script de Lua** que:

1. Lee el número de cupos disponibles.
2. Verifica que haya al menos uno.
3. Lo decrementa.

Todo esto ocurre en **una sola operación atómica**, ya que Redis ejecuta los scripts de Lua de forma indivisible: ninguna otra operación puede intercalarse mientras el script corre. Esto elimina la condición de carrera sin necesidad de bloqueos a nivel de base de datos, y Redis puede sostener un volumen de operaciones por segundo muy superior al de una base de datos relacional bajo el mismo patrón de acceso.

Si el resultado del script indica que no hay cupos, la reserva se rechaza de inmediato. Si hay cupo disponible, se resta y se continúa con el proceso de creación de la reserva.

### Por qué esta decisión (y no otra)

Se evaluaron dos alternativas antes de llegar a esta solución:

- **Bloqueo pesimista en PostgreSQL**: consistencia inmediata, pero no escala bien ante picos de concurrencia.
- **Sistema de colas de espera virtual** (similar a plataformas de venta de tickets masivas): resuelve la escala, pero introduce una complejidad de infraestructura que no se justifica para el volumen actual del proyecto.

La combinación de Redis + Lua script ofrece un punto intermedio razonable: mantiene la simplicidad del código, resuelve el problema real de concurrencia, y es una decisión defendible técnicamente sin sobre-construir infraestructura que el proyecto no necesita todavía.

---

## 🔄 Procesamiento asíncrono con BullMQ

Una vez que Redis confirma que hay cupo disponible, el trabajo pesado de la reserva se delega a una cola de BullMQ, que se encarga de:

1. Descontar el cupo de forma definitiva en la tabla `Evento` en PostgreSQL.
2. Cambiar el estado de la reserva de `PENDING` a `CONFIRMED`.
3. Enviar un correo electrónico de confirmación al usuario.

Este enfoque desacopla el trabajo de escritura y notificación del tiempo de respuesta al usuario: la confirmación de "hay cupo" es prácticamente instantánea (gracias a Redis), mientras que el resto del proceso se completa en segundo plano sin bloquear la petición HTTP.

---

## 🖼️ Manejo de imágenes con Cloudinary

Cada evento puede tener múltiples imágenes asociadas. La subida se realiza directamente a Cloudinary, permitiendo cargar varias imágenes al mismo tiempo y almacenando únicamente las referencias (URLs) en la base de datos, sin sobrecargar el servidor propio con archivos binarios.

---

## 🗺️ Roadmap / próximas mejoras

- [ ] Índices en las tablas de mayor consulta (`Evento`, `Reserva`) para optimizar tiempos de respuesta en búsquedas frecuentes.
- [ ] Documentación de la API con Swagger/OpenAPI.
- [ ] Tests automatizados (unitarios e integración) para los flujos críticos de reserva.

---

## 🚀 Cómo correr el proyecto localmente

```bash
# Clonar el repositorio
git clone https://github.com/samucarrillo17/Eventify.git
cd Eventify

# Instalar dependencias
npm install

# Configurar variables de entorno
cp .env.example .env
# Completar: credenciales de PostgreSQL, Redis, Cloudinary, JWT secret, etc.

# Levantar la aplicación
npm run start:dev
```

Requisitos previos: Node.js, PostgreSQL y Redis corriendo localmente (o vía Docker).

---

## 💬 Nota técnica

Este proyecto no busca implementar cada patrón de escalabilidad posible, sino aplicar la herramienta correcta al problema correcto: 2FA donde la seguridad lo amerita, Redis donde la velocidad y la concurrencia lo requieren, y colas donde el desacople del trabajo pesado mejora la experiencia del usuario. Esa es la decisión de diseño que se buscó reflejar en Eventify.