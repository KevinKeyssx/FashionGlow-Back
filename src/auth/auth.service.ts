import {
	Injectable,
	UnauthorizedException,
	ConflictException,
	NotFoundException,
	ForbiddenException,
	BadRequestException,
} from '@nestjs/common';

import { User, Role, Prisma } from '@prisma/client';

import { PrismaService }    from '../prisma/prisma.service';
import { LoginAdminDto }    from './dto/login-admin.dto';
import { CreateUserDto }    from './dto/create-user.dto';
import { UpdateUserDto }    from './dto/update-user.dto';
import { FilterUsersDto }   from './dto/filter-users.dto';


export interface LoginAdminResponse {
	authorized : boolean;
	user       : User;
}


@Injectable()
export class AuthService {

    constructor(
        private readonly prisma: PrismaService
    ) {}


    async loginAdmin( dto: LoginAdminDto ): Promise<LoginAdminResponse> {
		const user: User | null = await this.prisma.user.findUnique({
			where : { email: dto.email.toLowerCase().trim() },
		});

		if ( !user || ( user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN' ) || !user.isActive ) {
			throw new UnauthorizedException( 'Acceso denegado: usuario no autorizado o sin privilegios de administrador' );
		}

		return {
			authorized : true,
			user,
		};
	}


    async findAllUsers( filters?: FilterUsersDto ): Promise<User[]> {
		const andConditions: Prisma.UserWhereInput[] = [];

        const isActive = filters?.status === 'ACTIVE' ? true : filters?.status === 'INACTIVE' ? false : undefined;

		andConditions.push({ isActive });

		// if ( filters?.status === 'ACTIVE' ) {
			// andConditions.push({ isActive: true });
		// } else if ( filters?.status === 'INACTIVE' ) {
			// andConditions.push({ isActive: false });
		// }

        if ( filters?.role && filters.role !== 'ALL' ) {
			andConditions.push({ role: filters.role as Role });
		}

        if ( filters?.query ) {
			const q: string = filters.query.trim();
			andConditions.push({
				OR : [
					{ name  : { contains: q, mode: 'insensitive' } },
					{ email : { contains: q, mode: 'insensitive' } },
				],
			});
		}

		const where: Prisma.UserWhereInput = andConditions.length > 0 ? { AND: andConditions } : {};

		return await this.prisma.user.findMany({
			where,
			orderBy : { createdAt: 'desc' },
		});
	}


    async createUser( dto: CreateUserDto, requesterId?: string ): Promise<User> {
		const existingUser: User | null = await this.prisma.user.findUnique({
			where : { email: dto.email.toLowerCase().trim() },
		});

		if ( existingUser ) {
			throw new ConflictException( `Ya existe un usuario registrado con el correo ${ dto.email }` );
		}

		if ( requesterId ) {
			const requester: User | null = await this.prisma.user.findUnique({
				where : { id: requesterId },
			});

			if ( requester && requester.role === 'ADMIN' && dto.role === 'SUPER_ADMIN' ) {
				throw new ForbiddenException( 'Un administrador no tiene permisos para crear usuarios con rol Super Admin' );
			}
		}

		return await this.prisma.user.create({
			data : {
				email     : dto.email.toLowerCase().trim(),
				name      : dto.name.trim(),
				avatarUrl : dto.avatarUrl ?? null,
				role      : ( dto.role as Role ) ?? Role.ADMIN,
				isActive  : dto.isActive ?? true,
			},
		});
	}

	async updateUser( id: string, dto: UpdateUserDto, requesterId?: string ): Promise<User> {
		const targetUser: User | null = await this.prisma.user.findUnique({
			where : { id },
		});

		if ( !targetUser ) {
			throw new NotFoundException( `Usuario con ID '${ id }' no encontrado` );
		}

		if ( requesterId ) {
			const requester: User | null = await this.prisma.user.findUnique({
				where : { id: requesterId },
			});

			if ( requesterId === id ) {
				if ( dto.isActive === false ) {
					throw new BadRequestException( 'No puedes desactivar tu propia cuenta en sesión' );
				}

                if ( requester && requester.role === 'ADMIN' && dto.role === 'SUPER_ADMIN' ) {
					throw new ForbiddenException( 'No puedes auto-ascenderte al rol de Super Admin' );
				}
			} else if ( requester && requester.role === 'ADMIN' ) {
				if ( targetUser.role === 'ADMIN' || targetUser.role === 'SUPER_ADMIN' ) {
					throw new ForbiddenException( 'Un administrador no tiene permisos para modificar a otro administrador ni a un Super Admin' );
				}

                if ( dto.role === 'SUPER_ADMIN' ) {
					throw new ForbiddenException( 'Un administrador no tiene permisos para asignar el rol de Super Admin' );
				}
			}
		}

		return await this.prisma.user.update({
			where : { id },
			data  : {
				name      : dto.name !== undefined ? dto.name.trim() : undefined,
				avatarUrl : dto.avatarUrl !== undefined ? ( dto.avatarUrl ? dto.avatarUrl.trim() : null ) : undefined,
				role      : dto.role !== undefined ? ( dto.role as Role ) : undefined,
				isActive  : dto.isActive !== undefined ? dto.isActive : undefined,
			},
		});
	}


    async removeUser( id: string, requesterId?: string ): Promise<User> {
		const targetUser: User | null = await this.prisma.user.findUnique({
			where : { id },
		});

		if ( !targetUser ) {
			throw new NotFoundException( `Usuario con ID '${ id }' no encontrado` );
		}

		if ( requesterId === id ) {
			throw new BadRequestException( 'No puedes eliminar tu propia cuenta de usuario en sesión' );
		}

		if ( requesterId ) {
			const requester: User | null = await this.prisma.user.findUnique({
				where : { id: requesterId },
			});

			if ( requester && requester.role === 'ADMIN' ) {
				if ( targetUser.role === 'ADMIN' || targetUser.role === 'SUPER_ADMIN' ) {
					throw new ForbiddenException( 'Un administrador no tiene permisos para eliminar a otro administrador ni a un Super Admin' );
				}
			}
		}

		return await this.prisma.user.delete({
			where : { id },
		});
	}
}
