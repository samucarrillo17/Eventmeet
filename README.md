<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

# Nest blueprint

Este es el molde con el que trabajaras los proyectos con typeorm y postgreSQL. Ya tiene la configuraciones generales aplicacadas, tiene validaciones de `.env` con Joi, pero aqui vienen unas recomendaciones que te ahorraran tiempo.

## Configuraciones iniciales

Para instanciar el proyecto de la mejor manera y que este listo para el desarrollo, se utilizan las siguientes configuraciones:

- Hacer primeramente unn `yarn install`

- Es necesario cambiar las `.env` segun lo requiera tu proyecto.

- Se debe levantar la base de datos, para ello se utiliza el comando `docker-compose up -d`, nuevamente se deben cambiar variables como `container-name`



## Configuracion servicios

- Al crear un servicio se hace buena practica servir o mostrar los errores de una mejor manera, para ello utilizamos el logger de nest, en el servicio fuera del constructor lo importamos:
 ` private readonly logger = new Logger('ProductsService');`
 El mensaje 'ProductService' es completamente personalizable, se recomienda ponerle el servicio en el cual lo importas. Para usarlo solo es instanciarlo:
 `this.logger.error(error.message)`

- En el desarrollo de API se necesitan tener validaciones de errores de bd, se vuelven repetitivas si se necesitan en varias funciones, es recomendable crear una funcion handleException la cual se llama en cada funcion y esta se encarga de hacer todas las verificaciones, asi:
 ```
 private handleDBException(error: any) {
  //error 2305 es un error de violacion de restriccion de unicidad, es decir, 		que se esta intentando insertar un valor que ya existe en una columna que tiene una restriccion de unicidad
       if (error.code === '23505') {
         throw new BadRequestException(error.detail);
       }
       this.logger.error(error.message); // se le pasa el error.message para que se vea el error en los logs
       throw new InternalServerErrorException(
         'Unexpected error, check server logs',
       );
   }
  ```

