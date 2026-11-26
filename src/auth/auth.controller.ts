import {
	Controller,
	Post,
	Get,
	Patch,
	Delete,
	Body,
	Param,
	Query,
	Headers,
	UseGuards,
} from '@nestjs/common';
import {
	ApiTags,
	ApiSecurity,
	ApiHeader,
	ApiOperation,
} from '@nestjs/swagger';

import { User } from '@prisma/client';

import { AuthService, LoginAdminResponse }  from './auth.service';
import { LoginAdminDto }                    from './dto/login-admin.dto';
import { CreateUserDto }                    from './dto/create-user.dto';
import { UpdateUserDto }                    from './dto/update-user.dto';
import { FilterUsersDto }                   from './dto/filter-users.dto';
import { XSecretGuard }                     from './guards/x-secret.guard';


@ApiTags( 'Auth' )
@ApiSecurity( 'x-secret' )
@ApiHeader({
	name        : 'x-secret',
	description : 'Clave secreta x-secret requerida para autorización',
	required    : true,
})
@Controller( 'auth' )
export class AuthController {

    constructor(
        private readonly authService: AuthService
    ) {}


    @Post( 'login-admin' )
	@UseGuards( XSecretGuard )
	@ApiOperation({ summary: 'Iniciar sesión como administrador' })
	async loginAdmin( @Body() dto: LoginAdminDto ): Promise<LoginAdminResponse> {
		return await this.authService.loginAdmin( dto );
	}


    @Get( 'users' )
	@UseGuards( XSecretGuard )
	@ApiOperation({ summary: 'Obtener todos los usuarios con filtros' })
	async findAllUsers( @Query() filters?: FilterUsersDto ): Promise<User[]> {
		return await this.authService.findAllUsers( filters );
	}


    @Post( 'users' )
	@UseGuards( XSecretGuard )
	@ApiOperation({ summary: 'Crear un nuevo usuario' })
	async createUser(
		@Body() dto: CreateUserDto,
		@Headers( 'x-requester-id' ) requesterId?: string,
	): Promise<User> {
		return await this.authService.createUser( dto, requesterId );
	}


    @Patch( 'users/:id' )
	@UseGuards( XSecretGuard )
	@ApiOperation({ summary: 'Actualizar un usuario por ID' })
	async updateUser(
		@Param( 'id' ) id: string,
		@Body() dto: UpdateUserDto,
		@Headers( 'x-requester-id' ) requesterId?: string,
	): Promise<User> {
		return await this.authService.updateUser( id, dto, requesterId );
	}


    @Delete( 'users/:id' )
	@UseGuards( XSecretGuard )
	@ApiOperation({ summary: 'Eliminar un usuario por ID' })
	async removeUser(
		@Param( 'id' ) id: string,
		@Headers( 'x-requester-id' ) requesterId?: string,
	): Promise<User> {
		return await this.authService.removeUser( id, requesterId );
	}

}
