import { IsString, IsEnum, IsOptional, IsBoolean, Matches } from 'class-validator';
import { ColorFamily } from '@prisma/client';

export class UpdateColorDto {
	@IsOptional()
	@IsString()
	name?: string;

	@IsOptional()
	@IsEnum( ColorFamily )
	colorFamily?: ColorFamily;

	@IsOptional()
	@IsString()
	@Matches( /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/, {
		message	: 'El código hex debe tener formato válido (#RGB o #RRGGBB)',
	})
	hex?: string;

	@IsOptional()
	@IsBoolean()
	isActive?: boolean;
}
