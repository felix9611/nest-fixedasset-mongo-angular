import { Module } from '@nestjs/common'
import { MongooseModule } from '@nestjs/mongoose'
import { ActionRecordService } from '../action-record/actionRecord.service'
import { ActionRecord, ActionRecordSchema } from '../action-record/actionRecord.schame'
import { BlackList, BlackListSchema } from './blacklist.schema'
import { BlacklsitService } from './blacklist.service'

@Module({
    imports: [MongooseModule.forFeature([
        { name: ActionRecord.name, schema: ActionRecordSchema },
        { name: BlackList.name, schema: BlackListSchema }
    ])],
    providers: [
        ActionRecordService,
        BlacklsitService
    ],
    exports: [],
    controllers: []
})
export class BlacklistMoudule {}