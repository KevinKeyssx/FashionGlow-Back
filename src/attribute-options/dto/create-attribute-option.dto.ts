import { IsString, IsNotEmpty, IsOptional, IsBoolean } from 'class-validator';

export class CreateAttributeOptionDto {
	@IsString()
	@IsNotEmpty()
	attributeId: string;

	@IsString()
	@IsNotEmpty()
	displayValue: string;

	@IsString()
	@IsNotEmpty()
	filterSlug: string;

	@IsBoolean()
	@IsOptional()
	isActive?: boolean;
}
