import { IsOptional, IsString, IsIn, IsBoolean } from 'class-validator';

export class UpdateUserDto {
	@IsString({ message: 'El nombre debe ser una cadena de texto' })
	@IsOptional()
	name?: string;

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
