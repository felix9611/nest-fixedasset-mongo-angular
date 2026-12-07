import { Body, Controller, Get, HttpException, HttpStatus, Param, Post, Req, UseGuards } from '@nestjs/common'
import { BlacklsitService } from './blacklist.service';
import { BlackListCreateDto } from './blacklist.dto';
import { JwtPayload } from '../auth/auth.dto';
import { AuthGuard } from '../auth/AuthGuard';
import { ApiOperation } from '@nestjs/swagger';
import { BlackList } from './blacklist.schema';

@Controller('base/backlist')
export class BlacklistController {
    constructor(private readonly blacklsitService: BlacklsitService) {}
    
    @ApiOperation({ summary: 'Create Blacklist' })
    @Post('create')
    @UseGuards(AuthGuard)
    async create(@Body() createData: BlackListCreateDto, @Req() { user }: { user: JwtPayload }) {
        if (user.superAdmin === true) {
          return this.blacklsitService.create(createData)
        } else {
          throw new HttpException({ message: 'Access denied' }, HttpStatus.FORBIDDEN)
        }
    }

    @ApiOperation({ summary: 'Update Blacklist' })
    @Post('update')
    @UseGuards(AuthGuard)
    async update(@Body() create: BlackList, @Req() { user }: { user: JwtPayload }) {
        if (user.superAdmin === true) {
          return this.blacklsitService.update(create)
        } else {
          throw new HttpException({ message: 'Access denied' }, HttpStatus.FORBIDDEN)
        }
    }

    @ApiOperation({ summary: 'Get one data by id'})
    @Get('one/:id')
    async getOneById(@Param('id') id: string, @Req() { user }: { user: JwtPayload }) {
        if (user.superAdmin === true) {
          return await this.blacklsitService.getOneById(id)
        } else {
          throw new HttpException({ message: 'Access denied' }, HttpStatus.FORBIDDEN)
        }
    }


}