import { Body, Controller, HttpException, HttpStatus, Post, Req } from '@nestjs/common'
import { WriteOffService } from './write-off.service'
import { CreateListWriteOffRecordBody, CreateWriteOffRecrod, ListWriteOffReqBody, ListWriteOffReqDto, WriteOffQueryRes, WriteOffRecordBody, WriteOffRecordFullBody } from './write-off.dto'
import { ApiBody, ApiOperation, ApiResponse } from '@nestjs/swagger'
import { ReturnMsg } from 'src/tool/open-api-body'
import { JwtPayload } from '../auth/auth.dto'

@Controller('asset/write-off')
export class WriteOffController {
    constructor(private writeOffService: WriteOffService) {}

    @ApiOperation({ summary: 'Create Write Off Record' })
    @ApiBody({ type: CreateListWriteOffRecordBody })
    @ApiResponse({ description: 'If save successful', status: 201, type: WriteOffRecordBody })
    @ApiResponse({ description: 'If not save successful', status: 200, type: ReturnMsg })
    @Post('create')
    async create(@Body() createData: CreateWriteOffRecrod, @Req() { user }: { user: JwtPayload }) {
        if (user.superAdmin || user.manager) {
            return await this.writeOffService.create(createData)
        } else {
            throw new HttpException({ message: 'Access denied' }, HttpStatus.FORBIDDEN)
        }
    }

    @ApiOperation({ summary: 'List with filter'})
    @ApiBody({ type: ListWriteOffReqBody })
    @ApiResponse({ description: 'If successful', status: 201, type: [WriteOffRecordFullBody] })
    @Post('filter/list')
    async listWithFilter(@Body() query: ListWriteOffReqDto, @Req() { user }: { user: JwtPayload }) {
        if (user.superAdmin === true) {
             return await this.writeOffService.listWithFilter(query)

        } else {
            const allowedPlaceIds = user.placeIds ?? []
            if (allowedPlaceIds.length === 0) {
                throw new HttpException({ message: 'Access denied' }, HttpStatus.FORBIDDEN)
            }
            if (query.placeIds?.length && query.placeIds.some(id => !allowedPlaceIds.includes(id))) {
                throw new HttpException({ message: 'Location access denied' }, HttpStatus.FORBIDDEN)
            }
            return await this.writeOffService.listWithFilter({
                ...query,
                placeIds: query.placeIds?.length ? query.placeIds : allowedPlaceIds,
            })
        }
    }

    @ApiOperation({ summary: 'Page and list'})
    @ApiBody({ type: ListWriteOffReqBody })
    @ApiResponse({ description: 'If successful', status: 201, type: WriteOffQueryRes })
    @Post('list')
    async list(@Body() query: ListWriteOffReqDto, @Req() { user }: { user: JwtPayload }) {
        if (user.superAdmin === true) {
            return await this.writeOffService.listAndPage(query)
        } else {
            const allowedPlaceIds = user.placeIds ?? []
            if (allowedPlaceIds.length === 0) {
                throw new HttpException({ message: 'Access denied' }, HttpStatus.FORBIDDEN)
            }
            if (query.placeIds?.length && query.placeIds.some(id => !allowedPlaceIds.includes(id))) {
                throw new HttpException({ message: 'Location access denied' }, HttpStatus.FORBIDDEN)
            }
            return await this.writeOffService.listWithFilter({
                ...query,
                placeIds: query.placeIds?.length ? query.placeIds : allowedPlaceIds,
            })
        }
    }
}