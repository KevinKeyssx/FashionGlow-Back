import { IsOptional, IsString, IsIn } from 'class-validator';
import { ColorFamily } from '@prisma/client';

export class FilterColorsDto {
	@IsOptional()
	@IsString()
	query?: string;

	@IsOptional()
	@IsIn( [ 'ALL', 'ACTIVE', 'INACTIVE' ] )
	status?: 'ALL' | 'ACTIVE' | 'INACTIVE';

	@IsOptional()
	@IsIn( [ 'ALL', ...Object.values( ColorFamily ) ] )
	colorFamily?: ColorFamily | 'ALL';
}
