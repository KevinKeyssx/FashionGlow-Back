import { Global, Module } from '@nestjs/common';

import { ExportService }        from './export/export.service';
import { FileManagerService }   from './file-manager/file-manager.service';

@Global()
@Module({
	providers	: [ ExportService, FileManagerService ],
	exports		: [ ExportService, FileManagerService ],
})
export class CommonModule {}
