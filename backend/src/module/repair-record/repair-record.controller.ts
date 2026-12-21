import { Body, Controller, Param, Post, UseGuards, Get, Req, HttpException, HttpStatus } from '@nestjs/common'
import { RepairRecordService } from './repair-record.service'
import { CreateRepairRecordDto, UpdateRepairRecordDto, ListRepairRecordDto, CreateRepairRecordBody, RepairRecordBody, ListRepairRecordQuery, ListRepairRecordQueryRes, UpdateRepairRecordBody, UploadRepairRecordBody, UploadRepairRecordDto } from './repair-record.dto'
import { AuthGuard } from '../auth/AuthGuard'
import { ApiBody, ApiOperation, ApiResponse } from '@nestjs/swagger'
import { ReturnMsg } from 'src/tool/open-api-body'
import { JwtPayload } from '../auth/auth.dto'

@Controller('asset/repair-record')
export class RepairRecordController {
    constructor(private repairRecordService: RepairRecordService) {}

    @ApiOperation({ summary: 'Create Repair Record' })
    @ApiBody({ type: CreateRepairRecordBody })
    @ApiResponse({ description: 'If save successful', status: 201, type: RepairRecordBody })
    @ApiResponse({ description: 'If not save successful', status: 200, type: ReturnMsg })
    @Post('create')
    async create(@Body() createData: CreateRepairRecordDto) {
        return await this.repairRecordService.create(createData)
    }

    @ApiOperation({ summary: 'Update Department' })
    @ApiBody({ type: UpdateRepairRecordBody })
    @ApiResponse({ description: 'If not save successful',status: 200, type: ReturnMsg })
    @Post('update')
    async update(@Body() updateData: UpdateRepairRecordDto) {
        return await this.repairRecordService.update(updateData)
    }

    @ApiOperation({ summary: 'Get One by Id' })
    @ApiResponse({ status: 201, type: RepairRecordBody })
    @ApiResponse({ description: 'If no data', status: 200, type: ReturnMsg })
    @Get('one/:id')
    async getOneById(@Param('id') id: string) {
        return await this.repairRecordService.getOneById(id)
    }

    @ApiOperation({ summary: 'Void One by Id' })
    @ApiResponse({  description: 'Return message only', status: 200, type: ReturnMsg })
    @Get('void/:id')
    async voidOneById(@Param('id') id: string, @Req() { user }: { user: JwtPayload }) {
        if (user.superAdmin === true) {
            return await this.repairRecordService.invalidate(id)
        } else {
            throw new HttpException({ message: 'Access denied' }, HttpStatus.FORBIDDEN)
        } 
    }

    @ApiOperation({ summary: 'List with filter' })
    @ApiBody({ type: ListRepairRecordQuery })
    @ApiResponse({ status: 200,  type: [RepairRecordBody] })
    @Post('filter/list')
    async listWithFilter(@Body() query: ListRepairRecordDto) {
        return await this.repairRecordService.listWithFilter(query)
    }
    
    @ApiOperation({ summary: 'Lsit and page' })
    @ApiBody({ type: ListRepairRecordQuery })
    @ApiResponse({ status: 200,  type: ListRepairRecordQueryRes })
    @Post('list')
    async list(@Body() query: ListRepairRecordDto) {
        return await this.repairRecordService.listAndPage(query)
    }

    @ApiOperation({ summary: 'Batch Create' })
    @ApiBody({ type: [UploadRepairRecordBody] })
    @Post('batch-create')
    async importData(@Body() createDatas: UploadRepairRecordBody[], @Req() { user }: { user: JwtPayload }) {
        if (user.superAdmin === true) {
            return await this.repairRecordService.importData(createDatas as UploadRepairRecordDto[])
        } else {
            throw new HttpException({ message: 'Access denied' }, HttpStatus.FORBIDDEN)
        } 
    }
}