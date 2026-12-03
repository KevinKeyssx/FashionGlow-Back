import { IsArray, IsNotEmpty, IsString } from 'class-validator';

export class SetSubcategorySizesDto {
	@IsArray()
	@IsString({ each: true })
	@IsNotEmpty({ each: true })
	sizeIds: string[];
}
