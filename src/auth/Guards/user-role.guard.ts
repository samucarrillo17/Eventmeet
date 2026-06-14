// import { Reflector } from '@nestjs/core';
// import { BadRequestException, CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
// import { Observable } from 'rxjs';
// import { Usuario } from '../entities/usuario.entity';
// import { META_ROLES } from '../decorator/role-protected.decorator';

// @Injectable()
// export class UserRoleGuard implements CanActivate {
//   constructor(
//     private readonly reflector: Reflector,
//   ) {}
//   canActivate(
//     context: ExecutionContext,
//   ): boolean | Promise<boolean> | Observable<boolean> {

    
//       const validRoles = this.reflector.get<string[]>(META_ROLES, context.getHandler());
      
//       if(!validRoles || validRoles.length === 0){
//         return true; //si no hay roles validos, entonces se permite el acceso a la ruta, es decir, no se hace ninguna validacion de roles
//       }
  
//       const req = context.switchToHttp().getRequest();
//       const user = req.user as Usuario;

//       // const isAuthorized = user.roles.some(roles => validRoles.includes(roles));

//       // if(!isAuthorized){
//       //   throw new ForbiddenException(`User ${user.name} need a valid role`);
//       // }

      

//       return true;




//   }
// }
