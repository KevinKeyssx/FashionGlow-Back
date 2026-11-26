import { IsString, IsNotEmpty, IsOptional, IsBoolean } from 'class-validator';

export class CreateSubcategoryDto {
	@IsString()
	@IsNotEmpty()
	categoryId: string;

	@IsString()
	@IsNotEmpty()
	name: string;

	@IsString()
	@IsNotEmpty()
	slug: string;

	@IsBoolean()
	@IsOptional()
	isActive?: boolean;
}
