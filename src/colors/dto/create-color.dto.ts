import { IsString, IsNotEmpty, IsEnum, IsOptional, IsBoolean, Matches } from 'class-validator';
import { ColorFamily } from '@prisma/client';

export class CreateColorDto {
	@IsString()
	@IsNotEmpty()
	name: string;

	@IsEnum( ColorFamily )
	colorFamily: ColorFamily;

	@IsString()
	@Matches( /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/, {
		message	: 'El código hex debe tener formato válido (#RGB o #RRGGBB)',
	})
	hex: string;

	@IsOptional()
	@IsBoolean()
	isActive?: boolean;
}
