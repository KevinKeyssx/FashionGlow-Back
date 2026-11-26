import {
	CanActivate,
	ExecutionContext,
	Injectable,
	ForbiddenException,
} from '@nestjs/common';
import { Request } from 'express';
import { ENVS } from '../../config/envs';

@Injectable()
export class XSecretGuard implements CanActivate {
	canActivate( context: ExecutionContext ): boolean {
		const req: Request = context.switchToHttp().getRequest<Request>();
		const secretHeader: string | string[] | undefined = req.headers[ 'x-secret' ];

		if ( !secretHeader || secretHeader !== ENVS.X_SECRET ) {
			throw new ForbiddenException( 'Acceso denegado: header x-secret inválido o faltante' );
		}

		return true;
	}
}
