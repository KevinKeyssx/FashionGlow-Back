import { IsEmail, IsNotEmpty, IsOptional, IsString, IsIn, IsBoolean } from 'class-validator';

export class CreateUserDto {
	@IsEmail({}, { message: 'El correo electrónico no es válido' })
	@IsNotEmpty({ message: 'El correo electrónico es requerido' })
	email: string;

	@IsString({ message: 'El nombre debe ser una cadena de texto' })
	@IsNotEmpty({ message: 'El nombre es requerido' })
	name: string;

	@IsString({ message: 'El avatar debe ser una cadena de texto' })
	@IsOptional()
	avatarUrl?: string;

	@IsString({ message: 'El rol debe ser una cadena de texto válida' })
	@IsIn( [ 'SUPER_ADMIN', 'ADMIN', 'CUSTOMER' ], { message: 'El rol debe ser SUPER_ADMIN, ADMIN o CUSTOMER' } )
	@IsOptional()
	role?: string;

	@IsBoolean({ message: 'El estado debe ser booleano' })
	@IsOptional()
	isActive?: boolean;
}
