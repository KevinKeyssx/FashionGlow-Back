import { Module } from '@nestjs/common';
import { AttributeDefinitionsController } from './attribute-definitions.controller';
import { AttributeDefinitionsService } from './attribute-definitions.service';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
	imports     : [ PrismaModule ],
	controllers : [ AttributeDefinitionsController ],
	providers   : [ AttributeDefinitionsService ],
	exports     : [ AttributeDefinitionsService ],
})
export class AttributeDefinitionsModule {}
