import { Body, Controller, Get, HttpException, HttpStatus, Param, Post, Req } from '@nestjs/common'
import { StockTakeService } from './stock-take.service'
import { CreateStockTakeFormBody, FullStockTakeBody, ListRecordReqBody, ListStockTakeBody, ListStockTakeDto, StockTakeBody, StockTakeForm, StockTakeItemBody, StockTakeItemDto, StockTakeItemDtoSubmit, SubmitStockTakeItemBody, UpdateStockTakeForm, UpdateStockTakeFormBody } from './stock-take.dto'
import { ReturnMsg } from 'src/tool/open-api-body'
import { ApiBody, ApiOperation, ApiResponse } from '@nestjs/swagger'
import { JwtPayload } from '../auth/auth.dto'


@Controller('asset/stock-take')
export class StockTakeController {
    constructor(
        private stockTakeService: StockTakeService
    ) {}

    @ApiOperation({ summary: 'Get one Stock Take Form by Id' })
    @ApiResponse({ description: 'If save successful', status: 201, type: FullStockTakeBody })
    @ApiResponse({ description: 'If not save successful', status: 200, type: ReturnMsg })
    @Get('one/:id')
    async getOneById(@Param('id') id: string, @Req() { user }: { user: JwtPayload }) {
        const data = await this.stockTakeService.getOneStockTake(id)
        if (user.superAdmin === false) {
            if (!data?.actionPlaceId || !user.placeIds.includes(data.actionPlaceId.toString())) {
                throw new HttpException({ message: 'Location access denied' }, HttpStatus.FORBIDDEN)
            } else {
                return data
            }
        } else {
            return data
        }
    }

    @ApiOperation({ summary: 'Create Stock Take Form' })
    @ApiBody({ type: CreateStockTakeFormBody })
    @ApiResponse({ description: 'If save successful', status: 201, type: StockTakeBody })
    @ApiResponse({ description: 'If not save successful', status: 200, type: ReturnMsg })
    @Post('create-form')
    async create(@Body() createBody: StockTakeForm, @Req() { user }: { user: JwtPayload }) {
        if (user.superAdmin == false) {
            if (!user.placeIds.includes(createBody.actionPlaceId)) {
                throw new HttpException({ message: 'Location access denied' }, HttpStatus.FORBIDDEN)
            } else {
                return await this.stockTakeService.create(createBody, user.username)
            }
        } else {
            return await this.stockTakeService.create(createBody, user.username)
        }
    }

    @ApiOperation({ summary: 'Update Stock Take Form' })
    @ApiBody({ type: UpdateStockTakeFormBody })
    @ApiResponse({ description: 'Return message only', status: 200, type: ReturnMsg })
    @Post('update-form')
    async update(@Body() createBody: UpdateStockTakeForm, @Req() { user }: { user: JwtPayload }) {
        if (user.superAdmin == false) {
            if (!user.placeIds.includes(createBody.actionPlaceId)) {
                throw new HttpException({ message: 'Location access denied' }, HttpStatus.FORBIDDEN)
            } else {
                return await this.stockTakeService.update(createBody)
            }
        } else {
            return await this.stockTakeService.update(createBody)
        }
    }   

    @ApiOperation({ summary: 'Void One by Id' })
    @ApiResponse({  description: 'Return message only', status: 200, type: ReturnMsg })
    @Get('void/:id')
    async voidById(@Param('id') id: string) {
        return await this.stockTakeService.finishOrVoid(id, 0)
    }

    @ApiOperation({ summary: 'Finish One by Id' })
    @ApiResponse({  description: 'Return message only', status: 200, type: ReturnMsg })
    @Get('finish/:id')
    async finishById(@Param('id') id: string, @Req() req: any) {
        return await this.stockTakeService.finishOrVoid(id, 2, req.user.username)
    }

    @ApiOperation({ summary: 'List Stock Take Form' })
    @ApiBody({ type: ListRecordReqBody })
    @ApiResponse({ description: 'If not save successful', status: 200, type: ListStockTakeBody })
    @Post('list')
    async listStockTakeForm(@Body() query: ListStockTakeDto, @Req() { user }: { user: JwtPayload }) {
        if (user.superAdmin === true) {
            return await this.stockTakeService.listStockTakeForm(query)
        } else {
            const allowedPlaceIds = user.placeIds ?? []
            if (allowedPlaceIds.length === 0) {
                throw new HttpException({ message: 'Access denied' }, HttpStatus.FORBIDDEN)
            }
            if (query.placeIds?.length && query.placeIds.some(id => !allowedPlaceIds.includes(id))) {
                throw new HttpException({ message: 'Location access denied' }, HttpStatus.FORBIDDEN)
            }
            return await this.stockTakeService.listStockTakeForm({
                ...query,
                placeIds: query.placeIds?.length ? query.placeIds : allowedPlaceIds,
            })
        }
    }

    @ApiOperation({ summary: 'Create Stock Take Form' })
    @ApiBody({ type: SubmitStockTakeItemBody })
    @ApiResponse({ description: 'If save successful', status: 201, type: StockTakeItemBody })
    @Post('item-submit')
    async stockTakeItemSubmit(@Body() data: StockTakeItemDtoSubmit) {
        return await this.stockTakeService.stockTakeItemSubmit(data)
    }
}