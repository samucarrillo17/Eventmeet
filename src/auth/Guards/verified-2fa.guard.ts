import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";

@Injectable()
export class Verified2FAGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user; // Aquí llega lo que retornó la estrategia


    if (user && user.require2FA === true) {
      throw new UnauthorizedException(
        'Debes completar la verificación de dos pasos (2FA)',
      );
    }

    return true; 
  }
}
