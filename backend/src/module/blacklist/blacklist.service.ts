import { Injectable } from '@nestjs/common'
import { Model } from 'mongoose'
import { BlackList } from './blacklist.schema'
import { InjectModel } from '@nestjs/mongoose'
import { BlackListCreateDto } from './blacklist.dto'
import { ActionRecordService } from '../action-record/actionRecord.service'

@Injectable()
export class BlacklsitService {
    constructor(
        @InjectModel(BlackList.name) private blackListModel: Model<BlackList>,
        private actionRecordService: ActionRecordService,
    ) {}

    async actionRecordRecord(actionName: string, actionMethod: string, actionData: any, actionSuccess: string) {
        return await this.actionRecordService.saveRecord({
            actionName,
            actionMethod,
            actionFrom: 'Staff Member',
            actionData,
            actionSuccess,
            createdAt: new Date()
        })
    }

    async isBlocked(ipAddress: string): Promise<boolean> {
        return Boolean(
            await this.blackListModel.exists({
                ipAddress,
                status: 1
            })
        )
    }

    async create(data: BlackListCreateDto) {
        const { ipAddress, asn, networkProvider, ...__data } = data
        const get = await this.blackListModel.exists({
            ipAddress,
            asn,
            networkProvider,
            status: 1
        })

        if (get) {
            await this.actionRecordRecord('Create Blacklist Record', 'POST', data, 'FAILURE')

            return {
                error: 'This record already exist!'
            }
        } else {
            const finalData = {
                ...__data,
                ipAddress,
                asn,
                networkProvider,
                status: 1,
                createdAt: new Date(),
                updatadAt: new Date()
            }

            const created = new this.blackListModel(finalData)
            const res = await created.save()

            if (res) {
                await this.actionRecordRecord('Create Blacklist Record', 'POST', data, 'Sussess')
                return res
            } else {
                await this.actionRecordRecord('Create Blacklist Record', 'POST', data, 'FAILURE')
                return {
                    error: 'Oooops! Something wrong, please try again!'
                }
            }
        }

    }

    async getOneById(_id: string) {
        const data = await this.blackListModel.findOne({
            _id
        })

        if (data) {
            return data
        } else {
            return {
                error: 'This record not exist!'
            }
        }
    }
}