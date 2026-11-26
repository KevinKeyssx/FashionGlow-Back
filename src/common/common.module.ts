import { Global, Module } from '@nestjs/common';
import { ExportService } from './export/export.service';

@Global()
@Module({
	providers	: [ ExportService ],
	exports		: [ ExportService ],
})
export class CommonModule {}
